import mysql.connector
import uuid
import hashlib
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from werkzeug.utils import secure_filename
from dotenv import load_dotenv
import os
import uuid
from openai import OpenAI
import fitz  # PyMuPDF for PDF
import pandas as pd
import xml.etree.ElementTree as ET
import shutil
import pickle
import json
import openpyxl
from docx import Document  # Import Document for Word file creation
import re
import zipfile  
from pycparser import c_parser, c_ast
import lizard
import html
import traceback
from collections import defaultdict
from openpyxl import load_workbook
from openpyxl.styles import Font, Alignment
from io import BytesIO
import os
from openpyxl.styles import Alignment
from copy import copy
import csv
# Import re for regular expressions
# Try to import llama_index, but don't fail if it's not available
try:
    from llama_index.core import VectorStoreIndex, SimpleDirectoryReader, ServiceContext
    LLAMA_INDEX_AVAILABLE = True
except ImportError:
    try:
        from llama_index import VectorStoreIndex, SimpleDirectoryReader, ServiceContext
        LLAMA_INDEX_AVAILABLE = True
    except ImportError:
        LLAMA_INDEX_AVAILABLE = False
        print("Warning: llama_index not available. Document indexing will be disabled.")

import os, base64, pickle, shutil, mysql.connector
load_dotenv()

# Initialize OpenAI client only if API key is available
openai_api_key = os.getenv("OPENAI_API_KEY")
if openai_api_key and openai_api_key != "your_openai_api_key_here":
    client = OpenAI(api_key=openai_api_key)
    OPENAI_AVAILABLE = True
else:
    OPENAI_AVAILABLE = False
    print("Warning: OpenAI API key not set. AI features will be disabled.")

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Global variable to track selected file for organization users
selected_organization_file = {
    "organization_name": None,
    "type_application": None,
    "department": None,
    "filename": None
}

# Database connection
try:
    db = mysql.connector.connect(host="localhost",user="root",password="root",database="sambot")
    cursor = db.cursor()
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        uuid VARCHAR(36) UNIQUE,
        name VARCHAR(100),
        email VARCHAR(100) UNIQUE,
        password VARCHAR(256)
    )
    """)
    
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS file_qa_history (
        id INT AUTO_INCREMENT PRIMARY KEY,
        uuid VARCHAR(36),
        filename VARCHAR(255),
        question TEXT,
        answer TEXT,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)
    
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS file_qa_history_organization (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255),
        organization_name VARCHAR(255),
        type_application VARCHAR(255),
        department VARCHAR(255),
        filename VARCHAR(255),
        question TEXT,
        answer TEXT,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)
    
    db.commit()
    print("✅ Database connected successfully")
except Exception as e:
    print(f"❌ Database connection failed: {e}")
    db = None
    cursor = None
#####################################################################################
#indisual user login and signup reset password
######################################################################################
@app.route('/signup', methods=['POST'])
def signup():
    data = request.json
    name = data.get("name")
    email = data.get("email")
    password = data.get("password")

    if not all([name, email, password]):
        return jsonify({"error": "Missing name, email, or password"}), 400
    cursor.execute("SELECT * FROM users WHERE email = %s", (email,))
    if cursor.fetchone():
        return jsonify({"error": "Email already registered"}), 409
    user_uuid = str(uuid.uuid4())
    hashed_pw = hashlib.sha256(password.encode()).hexdigest()
    cursor.execute("INSERT INTO users (uuid, name, email, password) VALUES (%s, %s, %s, %s)",
                   (user_uuid, name, email, hashed_pw))
    db.commit()

    return jsonify({
        "message": "User registered successfully",
        "uuid": user_uuid
    }), 201
    
@app.route('/login', methods=['POST'])
def login():
    data = request.json
    email = data.get("email")
    password = data.get("password")

    if not all([email, password]):
        return jsonify({"error": "Missing email or password"}), 400
    hashed_pw = hashlib.sha256(password.encode()).hexdigest()
    login_cursor = db.cursor(dictionary=True)
    login_cursor.execute("SELECT uuid, name FROM users WHERE email=%s AND password=%s", (email, hashed_pw))
    user = login_cursor.fetchone()

    if not user:
        return jsonify({"error": "Invalid email or password"}), 401

    return jsonify({
        "message": "Login successful",
        "uuid": user["uuid"],
        "name": user["name"]
    }), 200
@app.route('/reset_password', methods=['POST'])
def reset_password():
    data = request.json
    email = data.get("email")
    old_password = data.get("old_password")
    new_password = data.get("new_password")

    if not all([email, old_password, new_password]):
        return jsonify({"error": "Missing email, old password, or new password"}), 400

    old_hashed = hashlib.sha256(old_password.encode()).hexdigest()
    new_hashed = hashlib.sha256(new_password.encode()).hexdigest()

    # Check if user exists with old password
    cursor = db.cursor()
    cursor.execute("SELECT id FROM users WHERE email=%s AND password=%s", (email, old_hashed))
    user = cursor.fetchone()

    if not user:
        return jsonify({"error": "Invalid email or old password"}), 401

    # Update password
    cursor.execute("UPDATE users SET password=%s WHERE email=%s", (new_hashed, email))
    db.commit()

    return jsonify({"message": "Password reset successful"}), 200
#####################################################################################
# File upload and indexing for indisual users
######################################################################################
UPLOAD_FOLDER = "uploaded_files"
ALLOWED_EXTENSIONS = set(["pdf", "txt", "docx", "c", "cpp", "h", "json", "csv", "py", "md", "html", "xlsx"])
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Ensure upload folder exists
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# def allowed_file(filename):

def allowed_file(filename):
    if '.' not in filename:
        return False
    ext = filename.rsplit('.', 1)[1].lower().strip()
    return ext in ALLOWED_EXTENSIONS

def generate_storage_folder(uuid, filename):
    folder = os.path.join(UPLOAD_FOLDER, uuid, filename)
    os.makedirs(folder, exist_ok=True)
    return folder

def construct_index(directory_path, uuid, filename):
    if not LLAMA_INDEX_AVAILABLE:
        print("Warning: llama_index not available. Skipping index construction.")
        return None
    
    print("Constructing index for:", directory_path)
    storage_folder = generate_storage_folder(uuid, filename)
    try:
        documents = SimpleDirectoryReader(directory_path).load_data()
        index = VectorStoreIndex.from_documents(documents)
        with open(os.path.join(storage_folder, "index.pickle"), "wb") as f:
            pickle.dump(index, f)
        return index
    except Exception as e:
        print(f"Error constructing index: {e}")
        return None

def load_index(uuid, filename):
    if not LLAMA_INDEX_AVAILABLE:
        return None
    
    index_path = os.path.join(UPLOAD_FOLDER, uuid, filename, "index.pickle")
    try:
        with open(index_path, "rb") as f:
            return pickle.load(f)
    except Exception as e:
        print(f"Error loading index: {e}")
        return None

def insert_file_record(email, uuid, filename):
    conn = mysql.connector.connect(
        host="localhost",
        user="root",
        password="root",
        database="sambot"
    )
    cursor = conn.cursor()

    # Create table if it doesn't exist
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS file_uploads (
            id INT AUTO_INCREMENT PRIMARY KEY,
            email VARCHAR(255),
            uuid VARCHAR(255),
            filename VARCHAR(255),
            upload_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Insert the record
    cursor.execute(
        "INSERT INTO file_uploads (email, uuid, filename) VALUES (%s, %s, %s)",
        (email, uuid, filename)
    )

    conn.commit()
    conn.close()

@app.route('/upload', methods=['POST'])
def upload_file():
    try:
        file = request.files['file']
        email = request.form['email']
        uuid = request.form['uuid']

        if not allowed_file(file.filename):
            print("Invalid file type:", file.filename)
            return jsonify({"error": "Invalid file type"}), 400

        filename = secure_filename(file.filename)
        user_dir = os.path.join(UPLOAD_FOLDER, uuid, filename)
        os.makedirs(user_dir, exist_ok=True)

        file_path = os.path.join(user_dir, filename)
        file.save(file_path)

        construct_index(user_dir, uuid, filename)
        insert_file_record(email, uuid, filename)

        return jsonify({"message": "File uploaded and indexed", "uuid": uuid, "filename": filename})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/ask', methods=['POST'])
def ask_question():
    try:
        data = request.get_json()
        uuid = data["uuid"]
        filename = data["filename"]
        question = data["question"]

        if not LLAMA_INDEX_AVAILABLE:
            answer = "Sorry, document indexing is not available. Please check your installation."
        elif not OPENAI_AVAILABLE:
            answer = "Sorry, AI features are not available. Please set your OpenAI API key."
        else:
            index = load_index(uuid, filename)
            if index is None:
                answer = "Sorry, the document index could not be loaded. Please try uploading the document again."
            else:
                response = index.as_query_engine().query(question)
                answer = str(response)
        
        # Store the Q&A in database
        if db and cursor:
            cursor.execute("""
                INSERT INTO file_qa_history (uuid, filename, question, answer)
                VALUES (%s, %s, %s, %s)
            """, (uuid, filename, question, answer))
            db.commit()
        
        return jsonify({"response": answer})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/deletefile', methods=['POST'])
def delete_file():
    try:
        data = request.get_json()
        uuid = data["uuid"]
        filename = data["filename"]

        folder_path = os.path.join(UPLOAD_FOLDER, uuid, filename)
        if os.path.exists(folder_path):
            shutil.rmtree(folder_path)

        conn = mysql.connector.connect(host="localhost", user="root", password="root", database="sambot")
        cursor = conn.cursor()
        cursor.execute("DELETE FROM file_uploads WHERE uuid=%s AND filename=%s", (uuid, filename))
        conn.commit()
        conn.close()

        return jsonify({"message": "File and index deleted"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500
@app.route('/documents/<uuid>', methods=['GET'])
def list_documents(uuid):
    try:
        conn = mysql.connector.connect(host="localhost", user="root", password="root", database="sambot")
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT filename, upload_time FROM file_uploads WHERE uuid = %s", (uuid,))
        files = cursor.fetchall()
        conn.close()

        return jsonify({"documents": files}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/document/<uuid>/<filename>', methods=['GET'])
def get_document(uuid, filename):
    try:
        conn = mysql.connector.connect(host="localhost", user="root", password="root", database="sambot")
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM file_uploads WHERE uuid = %s AND filename = %s", (uuid, filename))
        doc = cursor.fetchone()
        conn.close()

        if not doc:
            return jsonify({"error": "Document not found"}), 404

        return jsonify({"document": doc}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/qa_history/grouped/<uuid>', methods=['GET'])
def get_qa_history_grouped(uuid):
    try:
        conn = mysql.connector.connect(host="localhost", user="root", password="root", database="sambot")
        cursor = conn.cursor(dictionary=True)

        query = """
            SELECT filename, question, answer, timestamp 
            FROM file_qa_history 
            WHERE uuid = %s 
            ORDER BY filename, timestamp DESC
        """
        cursor.execute(query, (uuid,))
        rows = cursor.fetchall()

        result = {}
        for row in rows:
            filename = row["filename"]
            date_key = row["timestamp"].strftime("%Y-%m-%d")
            entry = {
                "question": row["question"],
                "answer": row["answer"],
                "timestamp": row["timestamp"].strftime("%Y-%m-%d %H:%M:%S")
            }

            if filename not in result:
                result[filename] = {}
            if date_key not in result[filename]:
                result[filename][date_key] = []

            result[filename][date_key].append(entry)

        return jsonify({
            "uuid": uuid,
            "history": result
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500
@app.route('/qa_history/clear_by_date', methods=['POST'])
def clear_qa_history_by_date():
    try:
        data = request.get_json()
        uuid = data.get("uuid")
        date_str = data.get("date")  # format: "YYYY-MM-DD"

        if not uuid or not date_str:
            return jsonify({"error": "UUID and date are required"}), 400

        conn = mysql.connector.connect(host="localhost", user="root", password="root", database="sambot")
        cursor = conn.cursor()
        cursor.execute("""
            DELETE FROM file_qa_history
            WHERE uuid = %s AND DATE(timestamp) = %s
        """, (uuid, date_str))
        conn.commit()
        conn.close()

        return jsonify({"message": f"History deleted for UUID: {uuid} on {date_str}"}), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

######################################################################################################
#ORGANIZATION LEVEL
######################################################################################################
#admin login and signup reset password

def create_admin_table():
    conn = mysql.connector.connect(
        host="localhost",
        user="root",
        password="root",
        database="sambot"
    )
    cursor = conn.cursor()
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS admin (
            id VARCHAR(36) PRIMARY KEY,
            name VARCHAR(255),
            email VARCHAR(255) UNIQUE,
            password VARCHAR(255),
            organization_name VARCHAR(255),
            is_admin TINYINT DEFAULT 1
        )
    """)
    
    conn.commit()
    cursor.close()
    conn.close()

#create_admin_table()
def get_db_connection():
    return mysql.connector.connect(
        host="localhost",
        user="root",
        password="root",
        database="sambot"
    )

def hash_password(password):
    return hashlib.sha256(password.encode()).hexdigest()

# ✅ Signup
@app.route('/admin/signup', methods=['POST'])
def admin_signup():
    data = request.get_json()
    admin_id = str(uuid.uuid4())
    name = data['name']
    email = data['email']
    password = hash_password(data['password'])
    org = data['organization_name']

    conn = get_db_connection()
    cursor = conn.cursor()
    create_admin_table()
    try:
        cursor.execute("""
            INSERT INTO admin (id, name, email, password, organization_name)
            VALUES (%s, %s, %s, %s, %s)
        """, (admin_id, name, email, password, org))
        conn.commit()
        return jsonify({"message": "Signup successful"}), 201
    except mysql.connector.Error as err:
        return jsonify({"error": str(err)}), 400
    finally:
        cursor.close()
        conn.close()

# ✅ Login
@app.route('/admin/login', methods=['POST'])
def admin_login():
    data = request.get_json()
    email = data['email']
    password = hash_password(data['password'])

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM admin WHERE email = %s AND password = %s", (email, password))
    admin = cursor.fetchone()
    cursor.close()
    conn.close()

    if admin:
        return jsonify({"message": "Login successful", "admin": admin}), 200
    else:
        return jsonify({"error": "Invalid credentials"}), 401

# ✅ Reset Password
@app.route('/admin/reset-password', methods=['POST'])
def admin_reset_password():
    data = request.get_json()
    email = data['email']
    new_password = hash_password(data['new_password'])

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE admin SET password = %s WHERE email = %s", (new_password, email))
    conn.commit()

    if cursor.rowcount > 0:
        message = "Password updated successfully"
    else:
        message = "Email not found"

    cursor.close()
    conn.close()
    return jsonify({"message": message})
#############################################################################################
###organization level file upload and indexing
#############################################################################################
def create_organizationuser_table():
    conn = mysql.connector.connect(
        host="localhost",
        user="root",
        password="root",
        database="sambot"
    )
    cursor = conn.cursor()
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS organizationuser (
            id VARCHAR(36) PRIMARY KEY,
            name VARCHAR(255),
            email VARCHAR(255) UNIQUE,
            password VARCHAR(255),
            organizationname VARCHAR(255),
            department VARCHAR(255),
            is_dphead TINYINT DEFAULT 0,
            is_user TINYINT DEFAULT 1,
            created_by_admin VARCHAR(36)
        )
    """)
    
    conn.commit()
    cursor.close()
    conn.close()

@app.route('/organizationuser/signup', methods=['POST'])
def organizationuser_signup():
    data = request.get_json()
    user_id = str(uuid.uuid4())
    name = data['name']
    email = data['email']
    password = hash_password(data['password'])
    organizationname = data['organizationname']
    department = data['department']
    is_dphead = int(data['is_dphead'])  # 1 or 0
    is_user = 0 if is_dphead == 1 else 1
    created_by_admin = data['created_by_admin']

    conn = get_db_connection()
    create_organizationuser_table()
    cursor = conn.cursor()
    try:
        cursor.execute("""
            INSERT INTO organizationuser 
            (id, name, email, password, organizationname, department, is_dphead, is_user, created_by_admin)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
        """, (user_id, name, email, password, organizationname, department, is_dphead, is_user, created_by_admin))
        conn.commit()
        return jsonify({"message": "Organization user signup successful"}), 201
    except mysql.connector.Error as err:
        return jsonify({"error": str(err)}), 400
    finally:
        cursor.close()
        conn.close()


# ✅ Login
@app.route('/organizationuser/login', methods=['POST'])
def organizationuser_login():
    data = request.get_json()
    email = data['email']
    password = hash_password(data['password'])

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM organizationuser WHERE email = %s AND password = %s", (email, password))
    user = cursor.fetchone()
    cursor.close()
    conn.close()

    if user:
        return jsonify({"message": "Login successful", "user": user}), 200
    else:
        return jsonify({"error": "Invalid credentials"}), 401


# ✅ Reset Password
@app.route('/organizationuser/reset-password', methods=['POST'])
def organizationuser_reset_password():
    data = request.get_json()
    email = data['email']
    new_password = hash_password(data['new_password'])

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE organizationuser SET password = %s WHERE email = %s", (new_password, email))
    conn.commit()
    message = "Password updated successfully" if cursor.rowcount > 0 else "Email not found"
    cursor.close()
    conn.close()

    return jsonify({"message": message})

#################################################################################################
#upload file for organization user
#################################################################################################   
def generate_storage_folder1(org_name, type_application, department, filename):
    folder = os.path.join(UPLOAD_FOLDER, org_name, type_application, department, filename)
    os.makedirs(folder, exist_ok=True)
    return folder 
def construct_index1(upload_dir,org_name, type_application, department, filename):
    if not LLAMA_INDEX_AVAILABLE:
        print("Warning: llama_index not available. Skipping index construction.")
        return None
    
    print("Constructing index for:", upload_dir)
    storage_folder = generate_storage_folder1(org_name, type_application, department, filename)
    try:
        documents = SimpleDirectoryReader(upload_dir).load_data()
        index = VectorStoreIndex.from_documents(documents)
        with open(os.path.join(storage_folder, "index.pickle"), "wb") as f:
            pickle.dump(index, f)
        return index
    except Exception as e:
        print(f"Error constructing index: {e}")
        return None

@app.route('/organization/upload', methods=['POST'])
def organization_upload_file():
    try:
        file = request.files['file']
        type_application = request.form['type_application']
        print("@@@@@", type_application)
        email = request.form['email']
        print("file",file)

        #if not allowed_file(file.filename):
         #   print("Invalid file type:", file.filename)
          #  return jsonify({"error": "Invalid file type"}), 400

        # Fetch user info from DB
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT organizationname, department, is_dphead 
            FROM organizationuser 
            WHERE email = %s
        """, (email,))
        user = cursor.fetchone()

        if not user:
            return jsonify({"error": "User not found"}), 404
        if user['is_dphead'] != 1:
            return jsonify({"error": "Only department heads can upload files"}), 403

        # Extract details
        org_name = user['organizationname']
        department = user['department']
        filename = secure_filename(file.filename)

        # Check if file already uploaded
        cursor.execute("""
            SELECT * FROM organization_file_uploads 
            WHERE organization_name = %s AND type_application = %s 
              AND department = %s AND filename = %s
        """, (org_name, type_application, department, filename))
        existing_file = cursor.fetchone()
        if existing_file:
            return jsonify({"message": "File already uploaded"}), 409

        # Create folder and save file
        user_dir = os.path.join(UPLOAD_FOLDER, org_name, type_application, department, filename)
        os.makedirs(user_dir, exist_ok=True)
        file_path = os.path.join(user_dir, filename)
        file.save(file_path)

        # Build index
        construct_index1(user_dir, org_name, type_application, department, filename)

        # Save upload metadata
        cursor.execute("""
            INSERT INTO organization_file_uploads
            (organization_name, type_application, department, filename, email)
            VALUES (%s, %s, %s, %s, %s)
        """, (org_name, type_application, department, filename, email))
        conn.commit()

        return jsonify({
            "message": "File uploaded and indexed",
            "organization_name": org_name,
            "type_application": type_application,
            "department": department,
            "filename": filename,
            "email": email
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()

@app.route('/delete_orgofile', methods=['POST'])
def delete_orgofile():
    try:
        data = request.get_json()
        email = data.get('email')
        filename = data.get('filename')
        org_name = data.get('organization_name')
        type_application = data.get('type_application')
        department = data.get('department')

        if not all([email, filename, org_name, type_application, department]):
            return jsonify({"error": "Missing required fields"}), 400

        conn = get_db_connection()
        cursor = conn.cursor()

        # Check if file exists in DB
        cursor.execute("""
            SELECT * FROM organization_file_uploads
            WHERE organization_name = %s AND type_application = %s 
              AND department = %s AND filename = %s AND email = %s
        """, (org_name, type_application, department, filename, email))
        record = cursor.fetchone()

        if not record:
            return jsonify({"error": "File not found"}), 404

        # Delete file and index from filesystem
        file_dir = os.path.join(UPLOAD_FOLDER, org_name, type_application, department, filename)
        if os.path.exists(file_dir):
            import shutil
            shutil.rmtree(file_dir)

        # Delete DB record
        cursor.execute("""
            DELETE FROM organization_file_uploads 
            WHERE organization_name = %s AND type_application = %s 
              AND department = %s AND filename = %s AND email = %s
        """, (org_name, type_application, department, filename, email))
        conn.commit()

        return jsonify({"message": "File deleted successfully"})

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()
@app.route('/documentlist', methods=['POST'])
def document_list():
    try:
        data = request.get_json()
        org_name = data.get('organization_name')
        department = data.get('department')
        type_application = data.get('type_application')

        if not all([org_name, department, type_application]):
            return jsonify({"error": "Missing filter parameters"}), 400

        conn = get_db_connection()
        cursor = conn.cursor()

        cursor.execute("""
            SELECT filename
            FROM organization_file_uploads
            WHERE organization_name = %s AND department = %s AND type_application = %s
        """, (org_name, department, type_application))
        
        rows = cursor.fetchall()
        filenames = [row[0] for row in rows]  # cursor is not using dictionary=True here

        return jsonify({"filenames": filenames})

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()
@app.route('/selectdocument', methods=['POST'])
def select_document():
    try:
        data = request.get_json()
        org_name = data.get('organization_name')
        department = data.get('department')
        type_application = data.get('type_application')
        filename = data.get('filename')

        if not all([org_name, department, type_application, filename]):
            return jsonify({"error": "Missing required parameters"}), 400

        conn = get_db_connection()
        cursor = conn.cursor()

        cursor.execute("""
            SELECT *
            FROM organization_file_uploads
            WHERE organization_name = %s AND department = %s AND type_application = %s AND filename = %s
        """, (org_name, department, type_application, filename))
        
        row = cursor.fetchone()

        if row:
            # Set the global variable for the selected file
            global selected_organization_file
            selected_organization_file = {
                "organization_name": org_name,
                "type_application": type_application,
                "department": department,
                "filename": filename
            }
            
            # Customize the returned fields based on your table structure
            result = {
                "organization_name": row[1],
                "department": row[3],
                "type_application": row[2],
                "filename": row[4],
                "message": "File selected successfully"
                # Add more columns if needed
            }
            return jsonify({"document": result})
        else:
            return jsonify({"message": "Document not found"}), 404

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()

@app.route('/askorganization', methods=['POST'])
def ask_organization_question():
    try:
        data = request.get_json()
        email = data.get("email")
        question = data.get("question")
        organization_name = data.get("organization_name")
        type_application = data.get("type_application")
        department = data.get("department")
        filename = data.get("filename")

        if not all([email, question, organization_name, type_application, department, filename]):
            return jsonify({"error": "Email, question, organization_name, type_application, department, and filename are required"}), 400

        # Verify user exists and has access to this organization/department
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT organizationname, department 
            FROM organizationuser 
            WHERE email = %s
        """, (email,))
        user = cursor.fetchone()

        if not user:
            return jsonify({"error": "User not found"}), 404

        # Check if user has access to the requested file's organization and department
        if (user['organizationname'] != organization_name or 
            user['department'] != department):
            return jsonify({"error": "Access denied. You can only access files from your organization and department."}), 403

        # Load the index for the requested file
        if not LLAMA_INDEX_AVAILABLE:
            answer = "Sorry, document indexing is not available. Please check your installation."
        elif not OPENAI_AVAILABLE:
            answer = "Sorry, AI features are not available. Please set your OpenAI API key."
        else:
            index_path = os.path.join(
                UPLOAD_FOLDER, 
                organization_name,
                type_application,
                department,
                filename,
                "index.pickle"
            )
            
            try:
                with open(index_path, "rb") as f:
                    index = pickle.load(f)
                response = index.as_query_engine().query(question)
                answer = str(response)
            except Exception as e:
                answer = f"Sorry, the document index could not be loaded. Error: {str(e)}"

        # Store the Q&A in database for organization users
        cursor.execute("""
            INSERT INTO file_qa_history_organization 
            (email, organization_name, type_application, department, filename, question, answer)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
        """, (
            email, 
            organization_name,
            type_application,
            department,
            filename,
            question, 
            answer
        ))
        conn.commit()

        return jsonify({
            "response": answer,
            "selected_file": filename,
            "organization": organization_name,
            "department": department
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()

@app.route('/get_qa_history_grouped_ask_organization_question', methods=['POST'])
def get_qa_history_grouped_organization():
    try:
        data = request.get_json()
        email = data.get('email')
        organization_name = data.get('organization_name')
        department = data.get('department')

        if not all([email, organization_name, department]):
            return jsonify({"error": "Email, organization_name, and department are required"}), 400

        # Verify user exists and has access to this organization/department
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT organizationname, department 
            FROM organizationuser 
            WHERE email = %s
        """, (email,))
        user = cursor.fetchone()

        if not user:
            return jsonify({"error": "User not found"}), 404

        # Check if user has access to the requested organization and department
        if (user['organizationname'] != organization_name or 
            user['department'] != department):
            return jsonify({"error": "Access denied. You can only access history from your organization and department."}), 403

        # Get Q&A history grouped by filename and date
        query = """
            SELECT filename, question, answer, timestamp 
            FROM file_qa_history_organization 
            WHERE email = %s AND organization_name = %s AND department = %s
            ORDER BY filename, timestamp DESC
        """
        cursor.execute(query, (email, organization_name, department))
        rows = cursor.fetchall()

        result = {}
        for row in rows:
            filename = row["filename"]
            date_key = row["timestamp"].strftime("%Y-%m-%d")
            entry = {
                "question": row["question"],
                "answer": row["answer"],
                "timestamp": row["timestamp"].strftime("%Y-%m-%d %H:%M:%S")
            }

            if filename not in result:
                result[filename] = {}
            if date_key not in result[filename]:
                result[filename][date_key] = []

            result[filename][date_key].append(entry)

        return jsonify({
            "email": email,
            "organization_name": organization_name,
            "department": department,
            "history": result
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()

@app.route('/delete_get_qa_history_grouped_ask_organization_question', methods=['POST'])
def delete_qa_history_grouped_organization():
    try:
        data = request.get_json()
        email = data.get('email')
        organization_name = data.get('organization_name')
        department = data.get('department')
        date_str = data.get('date')  # format: "YYYY-MM-DD"

        if not all([email, organization_name, department, date_str]):
            return jsonify({"error": "Email, organization_name, department, and date are required"}), 400

        # Verify user exists and has access to this organization/department
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT organizationname, department 
            FROM organizationuser 
            WHERE email = %s
        """, (email,))
        user = cursor.fetchone()

        if not user:
            return jsonify({"error": "User not found"}), 404

        # Check if user has access to the requested organization and department
        if (user['organizationname'] != organization_name or 
            user['department'] != department):
            return jsonify({"error": "Access denied. You can only delete history from your organization and department."}), 403

        # Delete Q&A history for the specific date
        cursor.execute("""
            DELETE FROM file_qa_history_organization
            WHERE email = %s AND organization_name = %s AND department = %s AND DATE(timestamp) = %s
        """, (email, organization_name, department, date_str))
        
        deleted_count = cursor.rowcount
        conn.commit()

        return jsonify({
            "message": f"History deleted successfully for {date_str}",
            "deleted_records": deleted_count,
            "email": email,
            "organization_name": organization_name,
            "department": department,
            "date": date_str
        }), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()
###############################################################################################################
#System Enginerring
###############################################################################################################
@app.route('/systemengineering', methods=['POST'])
def system_engineering():   
    try:
        data = request.get_json()
        email = data.get("email")
        question = data.get("question")
        organization_name = data.get("organization_name")
        type_application = data.get("type_application")
        department = data.get("department")
        filename = data.get("filename")

        # Input validation
        if not all([email, question, organization_name, type_application, department, filename]):
            return jsonify({"error": "Email, question, organization_name, type_application, department, and filename are required"}), 400

        # DB connection
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # Check if user has access
        cursor.execute("""SELECT organizationname, department FROM organizationuser WHERE email = %s""", (email,))
        user = cursor.fetchone()
        if not user:
            print("@@@@@@");
            return jsonify({"error": "User not found"}), 404

        if (user['organizationname'] != organization_name or user['department'] != department):
            return jsonify({"error": "Access denied. You can only access files from your organization and department."}), 403

        # Check AI/index availability
        if not LLAMA_INDEX_AVAILABLE:
            return jsonify({"error": "Document indexing is not available. Please check your installation."}), 500
        if not OPENAI_AVAILABLE:
            return jsonify({"error": "AI features are not available. Please set your OpenAI API key."}), 500

        index_path = os.path.join(UPLOAD_FOLDER, organization_name, type_application, department, filename, "index.pickle")            
        
        try:
            with open(index_path, "rb") as f:
                index = pickle.load(f)

            # Prompt and context
            context = (
                "Please generate a total of 100 unique technical devloper point of view detailed requirements in a tabular format. "
                "Ensure that no requirement is duplicated. Group these requirements into different categories (functional or non-functional) "
                "and include the category information in the generated Requirement ID.\n\n"
                "Table Columns:\n"
                "1. Requirement ID (in a special format combining categories use first REQ- then combine categories and all ID should capital)\n"
                "2. Functional or Non-functional of this requirement\n"
                "3. Categories of this requirement\n"
                "4. Module of this requirement\n"
                "5. Description of this requirement\n\n"
                "Instructions:\n"
                "- Use the symbol '|' to separate values in each row.\n"
                "- Start each new requirement on a new line.\n\n"
                "Provide each column value for each requirement in the following format:\n"
                "Requirement ID | Functional/Non-functional | Categories | Module | Description\n\n"
            )
            input_text_with_role_and_context = f"{question}.Context: {context}."
            response = index.as_query_engine().query(input_text_with_role_and_context)
            answer = str(response)

            if response and response.response is not None:
                formatted_response = response.response.replace('\n', '<br>')
                print("Final response:\n", formatted_response)
                lines = formatted_response.split('<br>')

                # Create requirements table if not exists
                cursor.execute("""
                    CREATE TABLE IF NOT EXISTS requirements (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        req_id VARCHAR(100),
                        req_text TEXT,
                        file_name VARCHAR(255),
                        email_id VARCHAR(100),
                        group_name VARCHAR(100),
                        req_type VARCHAR(50),
                        module VARCHAR(100),
                        status VARCHAR(50)
                    )
                """)

                status = "Indraft"
                for line in lines:
                    components = line.strip().split('|')
                    if len(components) == 5:
                        req_id = components[0].strip()
                        req_type = components[1].strip()
                        group_name = components[2].strip()
                        module = components[3].strip()
                        req_text = components[4].strip()

                        print("Requirement ID:", req_id)
                        print("Type:", req_type)
                        print("Category:", group_name)
                        print("Module:", module)
                        print("Description:", req_text)
                        print()

                        cursor.execute("""
                            INSERT INTO requirements 
                            (req_id, req_text, file_name, email_id, group_name, req_type, module, status)
                            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                            ON DUPLICATE KEY UPDATE 
                            req_text = VALUES(req_text),
                            file_name = VALUES(file_name),
                            email_id = VALUES(email_id),
                            group_name = VALUES(group_name),
                            req_type = VALUES(req_type),
                            module = VALUES(module),
                            status = VALUES(status)
                        """, (req_id, req_text, filename, email, group_name, req_type, module, status))
                    else:
                        print("This requirement is not in proper format. Skipping line.")
                        continue

                conn.commit()
                return jsonify(formatted_response)
            else:
                return jsonify({'error': 'No response found from query engine.'})

        except Exception as e:
            print("An error occurred while loading the index or inserting data:", str(e))
            return jsonify({'error': str(e)}), 500

    except Exception as e:
        print("A general error occurred:", str(e))
        return jsonify({'error': str(e)}), 500

@app.route('/show_requirement', methods=['GET', 'POST'])
def show_requirements():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    data = request.get_json()
    file_name = data.get("filename")
    emailId = data.get("email")
    cursor.execute("SELECT id, req_id, req_text,group_name,req_type,module,status FROM requirements WHERE file_name = %s AND email_id = %s", (file_name,emailId))
    requirements = cursor.fetchall()
    print("Requirements fetched from database:", requirements)
    conn.close()
    return jsonify(requirements=requirements)
@app.route('/clone_requirement', methods=['POST'])
def clone_requirement():
    conn = get_db_connection()
    cursor = conn.cursor()
    request_data = request.get_json()
    if not request_data:
        return jsonify({"error": "No data provided"}), 400
    req_id_to_clone = request.json.get('reqId')
    new_group_name = request.json.get('gropName')
    email_id = request.json.get('emailId')
    filename = request.json.get('fileName')
    cursor.execute("SELECT req_text, group_name, req_type, module FROM requirements WHERE req_id = %s", (req_id_to_clone,))
    original_requirement = cursor.fetchone()
    if original_requirement:
        cursor.execute("INSERT INTO requirements (req_text, group_name, req_type, module,file_name,req_id,email_id) VALUES (%s, %s, %s, %s, %s,%s,%s)",(original_requirement[0], new_group_name, original_requirement[2], original_requirement[3],filename ,req_id_to_clone,email_id,))
        conn.commit()
        return jsonify({"message": "Requirement cloned successfully with new group name."}), 200
    else:
        return jsonify({"error": "Requirement not found."}), 
@app.route('/move_requirement', methods=['GET', 'POST'])
def move_requirements():
    req_id = request.json.get('reqId')
    groupName = request.json.get('gropName')
    if not req_id or not groupName:
        return jsonify({"error": "reqId and groupName are required"}), 400
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE requirements SET group_name = %s WHERE req_id = %s", (groupName,req_id))
    conn.commit()
    return jsonify({'message': 'Requirement moved successfully'}) 
@app.route('/update_requirement', methods=['GET', 'POST'])
def update_requirements():
    input_text = request.json.get('inputText')
    req_text = request.json.get('req_text')
    groupName = request.json.get('groupName')
    req_type = request.json.get('req_type')
    module = request.json.get('module')
    print("req_text", req_text)
    filename = request.json.get('fileName')
    if not input_text or not req_text or not groupName or not req_type or not module:
        return jsonify({"error": "inputText, req_text, groupName, req_type, and module are required"}), 400
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE requirements SET req_text = %s ,group_name = %s,req_type =%s,module =%s WHERE req_text = %s", (input_text,groupName,req_type,module,req_text))
    conn.commit()
    return jsonify({'message': 'Requirement updated successfully'})
@app.route('/delete_requirement',methods=['GET','POST'])
def delete_requirement():
    req_text = request.json.get('req_text')
    reqGroupName = request.json.get('reqGroupName')
    print("req_text", req_text)
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM requirements WHERE req_text = %s AND group_name = %s", (req_text, reqGroupName))
    conn.commit()
    return jsonify({'message': 'Requirement deleted successfully'})
@app.route('/delete_allrequirement' , methods=['GET','POST'])
def delete_allrequirement():
    file_name = request.json.get('fileName')
    if not file_name:
        return jsonify({"error": "fileName is required"}), 400
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM requirements WHERE file_name = %s", (file_name,))
    conn.commit()
    return jsonify({'message': 'Requirement deleted successfully'})
@app.route('/add_requirement',methods=['GET','POST'])
def add_requirement():
    email_id = request.json.get('emailId')
    file_name = request.json.get('fileName')
    if not email_id or not file_name:
        return jsonify({"error": "emailId and fileName are required"}), 400
    conn = get_db_connection()
    cursor = conn.cursor()
    req_id = request.json.get('reqId')
    req_text = request.json.get('reqText')
    groupName = request.json.get('reqGroupName')
    requirementtype = request.json.get('reqType')
    module = request.json.get('reqModule')
    cursor.execute("INSERT INTO requirements (req_id, req_text, file_name, email_id,group_name,req_type,module) VALUES (%s, %s, %s,%s,%s,%s,%s)", (req_id, req_text, file_name,email_id,groupName,requirementtype,module))
    conn.commit()
    return jsonify({'message': 'Requirement Added successfully'})
@app.route('/download_requirement_inxslx', methods=['GET', 'POST'])
def download_requirement_inxslx():
    try:
        file_name = request.json.get('fileName')
        if not file_name:
            return jsonify({"error": "fileName is required"}), 400
        conn =get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT req_id, req_text,group_name,req_type,module FROM requirements WHERE file_name = %s", (file_name,))
        requirements = cursor.fetchall()
        df = pd.DataFrame(requirements, columns=['REQ_ID', 'REQ_Text', 'Group_Name','REQ_Type','Module'])
        excel_filename = "requirements.xlsx"
        df.to_excel(excel_filename, index=False)
        conn.close()
        #return send_file(excel_filename, as_attachment=True)
        response = send_file(excel_filename, as_attachment=True)
        response.headers['Content-Disposition'] = f'attachment; filename={file_name}'
        print("response",response)
        return response
    except Exception as e:
        print("An error occurred:", str(e))
        return jsonify({'error': 'An error occurred while fetching requirements.'}), 500    
@app.route('/download_requirement_word', methods=['GET', 'POST'])
def download_requirement_word():
    try:
        file_name = request.json.get('fileName')
        if not file_name:
            return jsonify({"error": "fileName is required"}), 400
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT req_id, req_text, group_name, req_type, module FROM requirements WHERE file_name = %s", (file_name,))
        requirements = cursor.fetchall()
        doc = Document()
        doc.add_heading('Requirements', level=1)
        for req in requirements:
            doc.add_paragraph(f"REQ_ID: {req[0]}")
            doc.add_paragraph(f"REQ_Text: {req[1]}")
            doc.add_paragraph(f"Group_Name: {req[2]}")
            doc.add_paragraph(f"REQ_Type: {req[3]}")
            doc.add_paragraph(f"Module: {req[4]}")
            doc.add_paragraph()  # Add an empty paragraph for spacing
        word_filename = "requirements.docx"
        doc.save(word_filename)
        conn.close()
        response = send_file(word_filename, as_attachment=True)
        response.headers['Content-Disposition'] = f'attachment; filename={file_name}.docx'
        print("response", response)
        return response
    except Exception as e:
        print("An error occurred:", str(e))
        return jsonify({'error': str(e) }), 500
@app.route('/upload_requirement', methods=['POST'])
def upload_requirement():
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file part in the request'}), 400
        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No selected file'}), 400
        if file and allowed_file(file.filename):
            filename = secure_filename(file.filename)
            file.save(os.path.join(UPLOAD_FOLDER, filename))
            file_name = request.form.get('req_filename')
            df = pd.read_excel(os.path.join(UPLOAD_FOLDER, filename))
            conn = get_db_connection()
            cursor = conn.cursor()
            category = request.form.get('category')
            module = request.form.get('module')
            for index, row in df.iterrows():
                req_id = row['req_id']
                req_text = row['req_text']
                group_name = category
                module = module
                file_name = file_name
                email_id = request.form.get('emailId')

                req_type = row['req_type']
                cursor.execute("INSERT INTO requirements (req_id, req_text, file_name, email_id, group_name,req_type,module) VALUES (%s, %s, %s, %s, %s,%s,%s)", (req_id, req_text, file_name, email_id, group_name,req_type,module))
            conn.commit()
            #conn.close()
            os.remove(os.path.join(UPLOAD_FOLDER, filename))

            return jsonify({'success': 'File uploaded and requirements inserted successfully'}), 200
        else:
            return jsonify({'error': 'Invalid file extension, only .xlsx files are allowed'}), 400
    except Exception as e:
        print("An error occurred:", str(e))
        return jsonify({'error': 'An error occurred while uploading and inserting requirements.'}), 500     
@app.route('/upload_Allrequirement', methods=['POST'])
def upload_Allrequirement():
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file part in the request'}), 400

        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No selected file'}), 400

        if file and allowed_file(file.filename):
            filename = secure_filename(file.filename)
            filepath = os.path.join(UPLOAD_FOLDER, filename)
            file.save(filepath)

            df = pd.read_excel(filepath)
            file_name = request.form.get('file_name')
            email_id = request.form.get('email_id')

            conn = get_db_connection()
            cursor = conn.cursor()

            for _, row in df.iterrows():
                cursor.execute("""
                    INSERT INTO requirements (req_id, req_text, file_name, email_id, group_name, req_type, module)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                """, (
                    row['req_id'], row['req_text'], file_name, email_id,
                    row['group_name'], row['req_type'], row['module']
                ))

            conn.commit()
            conn.close()
            os.remove(filepath)

            return jsonify({'success': 'File uploaded and requirements inserted successfully'}), 200
        else:
            return jsonify({'error': 'Invalid file extension, only .xlsx files are allowed'}), 400

    except Exception as e:
        print("An error occurred:", str(e))
        return jsonify({'error': 'An error occurred while uploading and inserting requirements.'}), 500
@app.route('/delete_requirement_categories', methods=['POST'])
def delete_requirement_categories():
    group_name = request.json.get('group_name')
    module = request.json.get('module')
    if not group_name or not module:
        return jsonify({"error": "group_name and module are required"}), 400

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM requirements WHERE module = %s AND group_name = %s", (module, group_name))
    conn.commit()  # ✅ ensure changes are committed
    cursor.close()
    conn.close()
    return jsonify({'success': True, 'message': 'Requirement deleted successfully'})    
@app.route('/rename_categories', methods=['POST'])
def rename_categories():
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        data = request.json
        module = data.get('module')
        category = data.get('category')
        newCategoryName = data.get('newCategoryName')

        cursor.execute("UPDATE requirements SET group_name = %s WHERE group_name = %s AND module= %s", 
                       (newCategoryName, category, module))
        conn.commit()

        cursor.execute("UPDATE testcase SET group_name = %s WHERE group_name = %s AND module= %s", 
                       (newCategoryName, category, module))
        conn.commit()

        print(f"Updated category '{category}' to '{newCategoryName}' successfully.")
        return jsonify({'success': True, 'message': 'Categories renamed successfully'})  # ✅ Add success key

    except mysql.connector.Error as err:
        conn.rollback()
        print(f"Error: {err}")
        return jsonify({'error': str(err)}), 500

    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()

@app.route('/move_categories', methods=['POST'])
def move_categories():
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        data = request.json
        module = data.get('module')
        category = data.get('groupName')  # ✅ fixed key name
        oldGroupName = data.get('oldGroupName')

        cursor.execute("UPDATE requirements SET group_name = %s WHERE group_name = %s AND module = %s", 
                       (category, oldGroupName, module))
        conn.commit()

        cursor.execute("UPDATE testcase SET group_name = %s WHERE group_name = %s AND module = %s", 
                       (category, oldGroupName, module))
        conn.commit()

        return jsonify({'success': True, 'message': 'Categories moved successfully'})  # ✅ added success key

    except mysql.connector.Error as err:
        conn.rollback()
        print(f"Error: {err}")
        return jsonify({'error': str(err)}), 500

    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()

@app.route('/clone_categories', methods=['POST'])
def clone_categories():
    try:
        data = request.json
        module = data.get('module')
        groupName = data.get('groupName')  
        oldGroupName = data.get('oldGroupName')  
        email_id = data.get('emailId')  # fixed
        file_name = data.get('file_name')  # changed from request.form to json

        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM requirements WHERE group_name = %s AND module = %s", (oldGroupName, module))
        rows = cursor.fetchall()
        
        if rows:
            for row in rows:
                cursor.execute("""
                    INSERT INTO requirements (req_text, group_name, req_type, module, file_name, req_id, email_id)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                """, (row[2], groupName, row[6], module, file_name, row[1], email_id))

        conn.commit()
        return jsonify({'success': True, 'message': 'Categories cloned successfully'})
    except mysql.connector.Error as err:
        conn.rollback()
        print(f"Error: {err}")
        return jsonify({'error': str(err)}), 500
    finally:
        if 'cursor' in locals():
            cursor.close()

@app.route('/update_status_requirment', methods=['POST'])
def update_status_requirement():
    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        if not request.is_json:
            return jsonify({'error': 'Request must be JSON'}), 400       

        req_data = request.get_json()
        reqtext = req_data['reqtext']
        rid = req_data['reid']
        status = req_data['status']

        print(f"Executing SQL: UPDATE requirements SET status = %s WHERE ID = %s AND req_text= %s with parameters: ({status}, {rid}, {reqtext})")

        cursor.execute(
            "UPDATE requirements SET status = %s WHERE req_id = %s AND req_text = %s",
            (status, rid, reqtext)
        )
        conn.commit()

        return jsonify({'message': 'Status updated successfully'}), 200

    except mysql.connector.Error as err:
        print(f"MySQL Error: {err}")  # Debug print
        conn.rollback()
        return jsonify({'error': f'SQL Error: {err}'}), 500    

    except KeyError as e:
        return jsonify({'error': f'Missing JSON key: {e}'}), 400    

    except Exception as e:
        return jsonify({'error': f'Unexpected Error: {e}'}), 500    

    finally:
        cursor.close()
        conn.close()


@app.route('/update_graph', methods=['GET', 'POST'])
def update_graph():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor = conn.cursor()
    file_name = request.form.get('file_name')
    cursor.execute("SELECT id, req_id, req_text, group_name, req_type, module, status FROM requirements WHERE file_name = %s", (file_name,))
    requirements = cursor.fetchall()
    module_group_counts = {}
    module_counts = {}
    req_type_counts = {}
    status_counts = {"Approved": 0, "Inprogress": 0, "Draft": 0, "Reject": 0}
    
    for req in requirements:
        module = req[5]
        group_name = req[3]
        
        if module not in module_group_counts:
            module_group_counts[module] = {}
        if group_name in module_group_counts[module]:
            module_group_counts[module][group_name] += 1
        else:
            module_group_counts[module][group_name] = 1
        
        if module in module_counts:
            module_counts[module] += 1
        else:
            module_counts[module] = 1
        
        req_type = req[4]
        if req_type in req_type_counts:
            req_type_counts[req_type] += 1
        else:
            req_type_counts[req_type] = 1
        
        status = req[6]
        if status in status_counts:
            status_counts[status] +=  1
    conn.close()
    return jsonify(
        module_group_count=module_group_counts,
        module_count=module_counts,
        req_type_count=req_type_counts,
        status_count=status_counts
    )
def create_testcase_table():
    try:
        conn = mysql.connector.connect(
        host="localhost",
        user="root",
        password="root",
        database="sambot"
        )
        cursor = conn.cursor()

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS testcase (
                id INT AUTO_INCREMENT PRIMARY KEY,
                req_text TEXT,
                filename VARCHAR(255),
                email_id VARCHAR(255),
                req_id VARCHAR(100),
                tittel VARCHAR(255),
                objective TEXT,
                precondition TEXT,
                test_step TEXT,
                expected_result TEXT,
                actual_result TEXT,
                testcase_id VARCHAR(100),
                group_name VARCHAR(255),
                module VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        conn.commit()
        print("Table 'testcase' created or already exists.")

    except mysql.connector.Error as err:
        print(f"Error: {err}")
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()
    
@app.route('/systemengineeringtestcase', methods=['POST'])
def system_engineeringtestcase():   
    try:
        data = request.get_json()
        email = data.get("email")
        question = data.get("question")
        organization_name = data.get("organization_name")
        type_application = data.get("type_application")
        department = data.get("department")
        filename = data.get("filename")
        req_id = data.get('req_id')
        group_name = data.get('groupname')
        module = data.get('mod')

        if not all([email, question, organization_name, type_application, department, filename]):
            return jsonify({"error": "Email, question, organization_name, type_application, department, and filename are required"}), 400

        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""SELECT organizationname, department FROM organizationuser WHERE email = %s""", (email,))
        user = cursor.fetchone()
        if not user:
            return jsonify({"error": "User not found"}), 404

        if (user['organizationname'] != organization_name or user['department'] != department):
            return jsonify({"error": "Access denied. You can only access files from your organization and department."}), 403

        if not LLAMA_INDEX_AVAILABLE:
            return jsonify({"error": "Document indexing is not available. Please check your installation."}), 500
        if not OPENAI_AVAILABLE:
            return jsonify({"error": "AI features are not available. Please set your OpenAI API key."}), 500

        index_path = os.path.join(UPLOAD_FOLDER, organization_name, type_application, department, filename, "index.pickle")            

        with open(index_path, "rb") as f:
            index = pickle.load(f)

        context = (
            "Please draft 10 test cases for the following requirement. Ensure each test case follows this format:"
            " Test Case [Number]:"
            "Test Case ID: [Test Case ID]"
            "Title: [Descriptive title of the test case]"
            "Objective: [Objective of the test case]"
            "Preconditions: [Preconditions before executing the test]"
            "Test Steps:"
            " 1. [Step 1 of the test case]"
            " 2. [Step 2 of the test case]"
            " 3. [Additional steps if needed]"
            "Actual Result: [What happened during the test]"
            "Expected Result: [What was expected to happen]"
            "Repeat the above format for 10 different test cases with unique IDs and titles. Tailor each test case based on the given requirement."
            "The requirement is: "
            "[Insert the actual requirement here, describing what the test cases should validate.]"
            "Please ensure the format includes HTML line breaks (&lt;br&gt;) like the following example:"
            "Test Case 1:&lt;br&gt;Test Case ID: TC001&lt;br&gt;Title: [Title]&lt;br&gt;Objective: [Objective]&lt;br&gt;Preconditions: [Preconditions]&lt;br&gt;Test Steps:&lt;br&gt;1. [Step 1]&lt;br&gt;2. [Step 2]&lt;br&gt;Actual Result: [Result]&lt;br&gt;Expected Result: [Expected]&lt;br&gt;"            
        )

        input_text_with_role_and_context = f"{question}.Context: {context}."
        response = index.as_query_engine().query(input_text_with_role_and_context)
        answer = str(response)

        if response and response.response is not None:
            formatted_response = response.response.replace('\n', '<br>')
            test_cases_list = re.split(r'Test Case ID:', formatted_response)[1:]

            for test_case_text in test_cases_list:
                testcase_id = title = objective = precondition = actual_result = expected_result = ""
                test_steps = []
                lines = test_case_text.strip().split('<br>')
                if lines:
                    testcase_id = lines[0].strip()  
                for line in lines:
                    line = line.strip()
                    if "Title:" in line:
                        title = line.split("Title:")[1].strip()
                    elif "Objective:" in line:
                        objective = line.split("Objective:")[1].strip()
                    elif "Preconditions:" in line:
                        precondition = line.split("Preconditions:")[1].strip()
                    elif "Test Steps:" in line:
                        steps_text = re.search(r'Test Steps:(.*?)Actual Result:', test_case_text, re.DOTALL)
                        if steps_text:
                            step_lines = steps_text.group(1).split('<br>')
                            test_steps = [step.strip().lstrip("1234567890.- ") for step in step_lines if step.strip()]
                    elif "Actual Result:" in line:
                        actual_result = ""
                    elif "Expected Result:" in line:
                        expected_result = line.split("Expected Result:")[1].strip()

                test_steps_str = '\n'.join(test_steps)

                create_testcase_table()
                cursor.execute("""
                    INSERT INTO testcase 
                    (req_text, filename, email_id, req_id, tittel, objective, precondition, test_step, expected_result, actual_result, testcase_id, group_name, module) 
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                """, (context, filename, email, req_id, title, objective, precondition, test_steps_str, expected_result, actual_result, testcase_id, group_name, module))

            conn.commit()
            return jsonify(formatted_response)

        else:
            return jsonify({'error': 'No response found from query engine.'})

    except Exception as e:
        print("An error occurred:", str(e))
        return jsonify({'error': str(e)}), 500
@app.route('/show_testcase', methods=['POST'])
def show_testcase():
    data = request.get_json()
    file_name = data.get('file_name')   # ✅ Now both from JSON
    emailId = data.get('emailId')
    print("file_name:", file_name)
    print("emailId:", emailId)
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT tittel, objective, precondition, test_step, expected_result, actual_result, testcase_id, group_name, module FROM testcase WHERE filename = %s AND email_id = %s",
        (file_name, emailId)
    )
    testcases = cursor.fetchall()
    testcase_list = [
        {
            'tittel': tittel,
            'objective': objective,
            'precondition': precondition,
            'test_step': test_step,
            'expected_result': expected_result,
            'actual_result': actual_result,
            'testcase_id': testcase_id,
            'group_name': group_name,
            'module': module
        }
        for tittel, objective, precondition, test_step, expected_result, actual_result, testcase_id, group_name, module in testcases
    ]
    print("Testcases fetched from database:", testcase_list)
    conn.close()
    return jsonify(testcases=testcase_list)

@app.route('/update_testcase', methods=['GET', 'POST'])
def update_testcase():
    Tittel = request.json.get('tittel')
    testcase_id = request.json.get('testcase_id')
    Objective = request.json.get('objective')
    Precondition = request.json.get('precondition')
    Test_step = request.json.get('test_step')
    Expected_result = request.json.get('expected_result')
    Actual_result = request.json.get('actual_result')
    file_name = request.form.get('file_name')
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE testcase SET tittel = %s,objective = %s,precondition =%s,test_step =%s,expected_result = %s,actual_result = %s WHERE testcase_id = %s", (Tittel,Objective,Precondition,Test_step,Expected_result,Actual_result,testcase_id))
    conn.commit()
    return jsonify({'message': 'testcase updated successfully'})
@app.route('/delete_testcase', methods=['GET', 'POST'])
def delete_testcase():
    tittel = request.json.get('tittel')
    group_name = request.json.get('group_name')
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("DELETE FROM testcase WHERE tittel = %s AND group_name = %s", (tittel, group_name))
    deleted_count = cursor.rowcount  # ✅ Number of rows deleted
    
    conn.commit()
    cursor.close()
    conn.close()
    
    return jsonify({
        'message': 'Testcase(s) deleted successfully',
        'deleted_count': deleted_count
    })
@app.route('/add_testcase',methods=['GET','POST'])
def add_testcase():

    email_id = request.json.get('emailId')
    filename = request.form.get('file_name')
    req_text = request.json.get('req_text')
    tittel = request.json.get('Tittel')
    objective = request.json.get('Objective')
    precondition = request.json.get('Precondition')
    test_step = request.json.get('Test_step')
    expected_result = request.json.get('Expected_result')
    actual_result = request.json.get('Actual_result')
    reqId = request.json.get('reqId')
    reqModule = request.json.get('reqModule')
    print()
    group_name = request.json.get('group_name')
    #description = request.json.get('description')
    testcase_id=request.json.get('Testcase_id')
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("INSERT INTO testcase (req_text,filename,email_id,req_id,tittel,objective,precondition,test_step,expected_result,actual_result,group_name,module,testcase_id) VALUES (%s, %s, %s, %s,%s,%s,%s,%s,%s,%s,%s,%s,%s)", (req_text,filename,email_id,reqId,tittel,objective,precondition,test_step,expected_result,actual_result,group_name,reqModule,testcase_id))
    conn.commit()
    return jsonify({'message': 'testcase Added successfully'})
@app.route('/clone_testcase', methods=['POST'])
def clone_testcase():
    conn = get_db_connection()
    cursor = conn.cursor()
    testcase_id = request.json.get('testcase_id')
    tittel = request.json.get('tittel')
    new_group_name = request.json.get('gropName')
    email_id = request.json.get('emailId')
    filename = request.json.get('fileName')
    cursor.execute("SELECT tittel, objective, precondition, test_step, expected_result, actual_result,group_name,module,req_id,req_text,filename,email_id  FROM testcase WHERE tittel = %s AND testcase_id =%s", (tittel,testcase_id,))
    original_testcase = cursor.fetchone()
    print(original_testcase)
    if original_testcase:
        cursor.execute("INSERT INTO testcase (req_text, filename, email_id, req_id, tittel, objective, precondition, test_step, expected_result, actual_result, testcase_id, group_name, module) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",(original_testcase[9],filename,email_id,original_testcase[8],original_testcase[0],original_testcase[1],original_testcase[2],original_testcase[3],original_testcase[4],original_testcase[5],testcase_id,new_group_name,original_testcase[7]))
        conn.commit()
        return jsonify({"message": "Testcase cloned successfully with new group name."}), 200
    else:
        return jsonify({"error": "Testcase not found."}), 404
@app.route('/move_testcase', methods=['GET', 'POST'])
def move_testcase():
    testcase_id = request.json.get('testcase_id')
    tittel = request.json.get('tittel')
    groupName = request.json.get('gropName')
    print("groupName=",groupName)
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE testcase SET group_name = %s WHERE testcase_id = %s AND tittel =%s", (groupName,testcase_id,tittel))
    conn.commit()
    return jsonify({'message': 'Testcase moved successfully'}) 

@app.route('/delete_alltestcase' , methods=['GET','POST'])
def delete_alltestcase():
    req_text = request.json.get('req_text')
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM testcase WHERE req_text = %s", (req_text,))
    conn.commit()
    return jsonify({'message': 'testcase deleted successfully'})
@app.route('/upload_testcase', methods=['POST'])
def upload_testcase():
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file part in the request'}), 400
        file = request.files['file']
        #print("file =",file)
        if file.filename == '':
            return jsonify({'error': 'No selected file'}), 400
        if file and allowed_file(file.filename):
            filename = secure_filename(file.filename)
            file.save(os.path.join(UPLOAD_FOLDER, filename))
            # session['uploaded_filename_req'] = filename
            df = pd.read_excel(os.path.join(UPLOAD_FOLDER, filename))
            conn = get_db_connection()
            cursor = conn.cursor()
            
            conn = mysql.connector.connect(user='root', password='passwordSAMSAN!1234', host='localhost', database='employee')
            cursor = conn.cursor()
            email_id = request.json.get('emailId')

            for index, row in df.iterrows():
                testcase_id = row['Testcase_id']
                tittel = row['Tittel']
                objective = row['Objective']
                precondition = row['Precondition']
                test_step = row['Test_step']
                expected_result = row['Expected_result']
                actual_result = row['Actual_result']
                req_text = row['req_text']
                group_name = row['Group_name']
                module = row['Module']
                file_name =request.form.get('file_name')
                email_id = request.json.get('emailId')
                req_id = row['req_id']
                cursor.execute("INSERT INTO testcase (req_text, filename, email_id, req_id, tittel, objective, precondition, test_step, expected_result, actual_result,group_name,module,testcase_id) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s,%s,%s,%s)", (req_text, file_name, email_id, req_id, tittel, objective, precondition, test_step, expected_result, actual_result,group_name,module,testcase_id))

            conn.commit()
            #conn.close()
            os.remove(os.path.join(UPLOAD_FOLDER, filename))

            return jsonify({'success': 'File uploaded and requirements inserted successfully'}), 200
        else:
            return jsonify({'error': 'Invalid file extension, only .xlsx files are allowed'}), 400
    except Exception as e:
        print("An error occurred:", str(e))
        return jsonify({'error': str(e)}), 500

@app.route('/download_testcase', methods=['GET', 'POST'])
def download_testcase():
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        file_name = request.form.get('file_name')
        cursor.execute("SELECT testcase_id,req_id,group_name,module,req_text,tittel,objective,precondition,test_step,expected_result,actual_result FROM testcase WHERE filename = %s", (file_name,))
        requirements = cursor.fetchall()
        df = pd.DataFrame(requirements, columns=['Testcase_ID','REQ_ID','Group_Name','Module','REQ_Text','Titel','Objective','Pre-Condition','Test_Step','Expected_Result','Actual_Result'])
        excel_filename = "/tmp/testcase.xlsx"
        df.to_excel(excel_filename, index=False)
        conn.close()
        return send_file(excel_filename, as_attachment=True)
    except Exception as e:
        print("An error occurred:", str(e))
        return jsonify({'error': 'An error occurred while fetching requirements.'}), 500

@app.route('/clone_categories_testcase', methods=['GET', 'POST'])
def clone_categories_testcase():
    try:
        data = request.json
        module = data.get('module')
        groupName = data.get('groupName')  
        oldGroupName = data.get('oldGroupName')  
        email_id = request.json.get('emailId')
        file_name =request.form.get('file_name')
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM testcase WHERE group_name = %s AND module = %s", (oldGroupName, module))
        rows = cursor.fetchall()
        if rows:
            for row in rows:
                print("row =", row)
                
                cursor.execute("INSERT INTO testcase (req_text, filename, email_id, req_id, tittel, objective, precondition, test_step, expected_result, actual_result, testcase_id, group_name, module) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",(row[1],file_name,email_id,row[4],row[5],row[6],row[7],row[8],row[9],row[10],row[11],groupName,row[13]))
        conn.commit()
        return jsonify({'message': 'Categories cloned successfully'})
    except mysql.connector.Error as err:
        conn.rollback()
        print(f"Error: {err}")
        return jsonify({'error': str(err)}), 500
    finally:
        if 'cursor' in locals():
            cursor.close() 

@app.route('/delete_testcase_categories', methods=['GET', 'POST'])
def delete_testcase_categories(): 
    group_name = request.json.get('group_name')
    module = request.json.get('module')
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM testcase WHERE module = %s AND group_name = %s", (module, group_name))
    deleted_count = cursor.rowcount 
    print("deleted_count", deleted_count)
    conn.commit()  # ✅ ensure changes are committed
    cursor.close()
    conn.close()
    return jsonify({'message': 'testcase deleted successfully'}) 
@app.route('/upload_testcase_categories', methods=['POST'])
def upload_testcase_categori():
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file part in the request'}), 400
        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No selected file'}), 400
        if file and allowed_file(file.filename):
            filename = secure_filename(file.filename)
            file.save(os.path.join(UPLOAD_FOLDER, filename))
            # session['uploaded_filename_req'] = filename
            df = pd.read_excel(os.path.join(UPLOAD_FOLDER, filename))
            conn = get_db_connection()
            cursor = conn.cursor()
            category = request.form.get('category')
            module = request.form.get('module')
            for index, row in df.iterrows():
                testcase_id = row['Testcase_id']
                tittel = row['Tittel']
                objective = row['Objective']
                precondition = row['Precondition']
                test_step = row['Test_step']
                expected_result = row['Expected_result']
                actual_result = row['Actual_result']
                req_text = row['req_text']
                group_name = category
                module = module
                file_name = request.form.get('file_name')
                email_id = request.json.get('emailId')
                req_id = row['req_id']
                cursor.execute("INSERT INTO testcase (req_text, filename, email_id, req_id, tittel, objective, precondition, test_step, expected_result, actual_result,group_name,module,testcase_id) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s,%s,%s,%s)", (req_text, file_name, email_id, req_id, tittel, objective, precondition, test_step, expected_result, actual_result,group_name,module,testcase_id))
            conn.commit()
            #conn.close()
            os.remove(os.path.join(UPLOAD_FOLDER, filename))

            return jsonify({'success': 'File uploaded and requirements inserted successfully'}), 200
        else:
            return jsonify({'error': 'Invalid file extension, only .xlsx files are allowed'}), 400
    except Exception as e:
        print("An error occurred:", str(e))
        return jsonify({'error': 'An error occurred while uploading and inserting requirements.'}), 500
@app.route('/update_graph_testcase', methods=['GET', 'POST'])
def update_graph_testcase():
    conn = get_db_connection()
    cursor = conn.cursor()
    file_name = request.form.get('file_name')
    cursor.execute("SELECT tittel, objective, precondition, test_step, expected_result, actual_result, testcase_id, group_name, module, req_text FROM testcase WHERE filename = %s", (file_name,))
    alltestcases = cursor.fetchall()   
    conn.close()
    module_group_counts = {}
    module_counts = {}
    req_text_counts={}
    for req in alltestcases:
        module = req[8]
        group_name = req[7]
        req_text =req[9]
        if module not in module_group_counts:
            module_group_counts[module] = {}
        if group_name in module_group_counts[module]:
            module_group_counts[module][group_name] += 1
        else:
            module_group_counts[module][group_name] = 1
        if module in module_counts:
            module_counts[module] += 1
        else:
            module_counts[module] = 1
        if req_text in req_text_counts:
            req_text_counts[req_text] +=1
        else:
            req_text_counts[req_text] = 1
    print("module count is",module_counts)
    print("Group inside the module count is",module_group_counts)
    print("requirment count in testcase is",req_text_counts)
    return jsonify(
        module_group_count=module_group_counts,
        module_count=module_counts,
        req_text_counts=req_text_counts
    )

@app.route('/SytemEnginerringmatlabcode', methods=['POST'])
def local_chat5():
    try:
        data = request.get_json()
        email = data.get("email")
        context = data.get("context")
        question = "write MATLAB code for. Also mention title"
        organization_name = data.get("organization_name")
        type_application = data.get("type_application")
        department = data.get("department")
        filename = data.get("filename")

        if not all([email,  organization_name, type_application, department, filename]):
            return jsonify({"error": "Email,  organization_name, type_application, department, and filename are required"}), 400

        # DB connection
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # Check if user has access
        cursor.execute("""SELECT organizationname, department FROM organizationuser WHERE email = %s""", (email,))
        user = cursor.fetchone()
        if not user:
            return jsonify({"error": "User not found"}), 404

        if user['organizationname'] != organization_name or user['department'] != department:
            return jsonify({"error": "Access denied. You can only access files from your organization and department."}), 403

        # Check AI/index availability
        if not LLAMA_INDEX_AVAILABLE:
            return jsonify({"error": "Document indexing is not available. Please check your installation."}), 500

        if not OPENAI_AVAILABLE:
            return jsonify({"error": "AI features are not available. Please set your OpenAI API key."}), 500

        index_path = os.path.join(UPLOAD_FOLDER, organization_name, type_application, department, filename, "index.pickle")

        if not os.path.exists(index_path):
            return jsonify({'error': 'Index file not found for the user.'}), 404

        with open(index_path, "rb") as f:
            index = pickle.load(f)
            query_engine = index.as_query_engine()
            input_text_with_role_and_context = (
                f"{question}: {context}. Act as senior MATLAB developer. "
                f"Write in code format. Define function logic properly. "
                f"Write each and every line of code with proper indentation so it can execute directly."
            )
            print("Query:", input_text_with_role_and_context)

        response = query_engine.query(input_text_with_role_and_context)

        if response and hasattr(response, 'response') and response.response:
            formatted_response = response.response.replace('\n', '<br>')
            return jsonify({"response": formatted_response})
        else:
            return jsonify({'error': 'No response found from query engine.'}), 500

    except Exception as e:
        print("An error occurred:", str(e))
        return jsonify({'error': str(e)}), 500

########################33#################################################
#Refacto code
##########################################################################






def extract_c_function(code, function_name):
    signature_pattern = re.compile(
        rf'\b[\w\s\*\[\],]+\b{function_name}\s*\([^;]*?\)\s*\{{',
        re.MULTILINE
    )
    match = signature_pattern.search(code)
    
    if not match:
        return None

    start_index = match.start()
    brace_index = code.find('{', match.end() - 1)

    brace_count = 1
    i = brace_index + 1
    while i < len(code) and brace_count > 0:
        if code[i] == '{':
            brace_count += 1
        elif code[i] == '}':
            brace_count -= 1
        i += 1

    return code[start_index:i].strip()

def extract_function_names(c_code):
    pattern = re.compile(
        r'''^[\t ]*                                      
        (?:[a-zA-Z_][\w\s\*\(\)]*)                       
        \s+                                              
        (?P<name>[a-zA-Z_][a-zA-Z0-9_]*)               
        \s*\([^;{]*\)                                   
        \s*\{                                           
        ''', re.MULTILINE | re.VERBOSE)
    control_keywords = {'if', 'for', 'while', 'switch', 'else'}
    functions = [match.group("name") for match in pattern.finditer(c_code)
                 if match.group("name") not in control_keywords]

    return functions
def generate_storage_folder2(org_name, type_application, department, filename,fname):
    folder = os.path.join(UPLOAD_FOLDER, org_name, type_application, department, filename,fname)
    os.makedirs(folder, exist_ok=True)
    return folder 
        
def construct_index2(org_name, type_application, department, filename, func_code, fname):
    if not LLAMA_INDEX_AVAILABLE:
        print("Warning: llama_index not available. Skipping index construction.")
        return None

    print("Constructing index for:", fname)
    storage_folder = generate_storage_folder2(org_name, type_application, department, filename, fname)
    
    try:
        func_path = os.path.join(storage_folder, f"{fname}.c")
        with open(func_path, "w", encoding='utf-8') as f:
            f.write(func_code)

        # ✅ Read from storage_folder directly
        documents = SimpleDirectoryReader(storage_folder).load_data()
        index = VectorStoreIndex.from_documents(documents)

        # Save index in the same folder
        with open(os.path.join(storage_folder, "index.pickle"), "wb") as f:
            pickle.dump(index, f)

        return index
    except Exception as e:
        print(f"Error constructing index: {e}")
        return None
  
@app.route('/uploadforccode', methods=['POST'])
def uploadforccode():
    global file_path
    try:
        file = request.files['file']
        type_application = request.form['type_application']
        print("@@@@@", type_application)
        email = request.form['email']

        if not allowed_file(file.filename):
            return jsonify({"error": "Invalid file type"}), 400

        # Fetch user info from DB
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT organizationname, department, is_dphead 
            FROM organizationuser 
            WHERE email = %s
        """, (email,))
        user = cursor.fetchone()

        if not user:
            return jsonify({"error": "User not found"}), 404
        if user['is_dphead'] != 1:
            return jsonify({"error": "Only department heads can upload files"}), 403

        # Extract details
        org_name = user['organizationname']
        department = user['department']
        filename = secure_filename(file.filename)

        # Check if file already uploaded
        cursor.execute("""
            SELECT * FROM organization_file_uploads 
            WHERE organization_name = %s AND type_application = %s 
              AND department = %s AND filename = %s
        """, (org_name, type_application, department, filename))
        existing_file = cursor.fetchone()
        if existing_file:
            return jsonify({"message": "File already uploaded"}), 409
        indexed_funcs = []
        func_codes = {}
        # Create folder and save file
        user_dir = os.path.join(UPLOAD_FOLDER, org_name, type_application, department, filename)
        os.makedirs(user_dir, exist_ok=True)
        file_path = os.path.join(user_dir, filename)
        file.save(file_path)
        with open(file_path, 'r', encoding='utf-8') as file:
            file_content = file.read()
        function_names = extract_function_names(file_content)
        for fname in function_names:
            try:
                func_code = extract_c_function(file_content, fname)
                construct_index2(org_name, type_application, department, filename,func_code,fname)
                # create_index_for_function(func_code, emailId, filename, fname)
                indexed_funcs.append(fname)
            except Exception as e:
                print(f"Failed to index {fname}: {e}")

        # Save upload metadata
        cursor.execute("""
            INSERT INTO organization_file_uploads
            (organization_name, type_application, department, filename, email)
            VALUES (%s, %s, %s, %s, %s)
        """, (org_name, type_application, department, filename, email))
        conn.commit()

        return jsonify({
            "message": "File uploaded and indexed",
            "organization_name": org_name,
            "type_application": type_application,
            "department": department,
            "filename": filename,
            "email": email
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()

@app.route('/upload-folder', methods=['POST'])
def upload_folder_zip():
    try:
        file = request.files['file']
        email = request.form['email']
        type_application = request.form['type_application']
        
        # Inline check for .zip extension
        if '.' not in file.filename or file.filename.rsplit('.', 1)[1].lower() != 'zip':
            return jsonify({"error": "Only .zip files are allowed"}), 400

        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""SELECT organizationname, department, is_dphead FROM organizationuser WHERE email = %s""", (email,))
        user = cursor.fetchone()
        if not user:
            return jsonify({"error": "User not found"}), 404
        if user['is_dphead'] != 1:
            return jsonify({"error": "Only department heads can upload files"}), 403
        org_name = user['organizationname']
        department = user['department']

        filename = secure_filename(file.filename)
        save_path = os.path.join(UPLOAD_FOLDER, org_name, type_application, department)
        os.makedirs(save_path, exist_ok=True)

        zip_path = os.path.join(save_path, filename)
        file.save(zip_path)
        with zipfile.ZipFile(zip_path, 'r') as zip_ref:
            zip_ref.extractall(save_path)
        os.remove(zip_path)

        return jsonify({
            "message": "Folder uploaded and extracted successfully",
            "saved_to": save_path
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500
@app.route('/list-ccode-files', methods=['GET'])
def get_uploaded_files():
    try:
        email = request.args.get('email')
        type_application = request.args.get('type_application')
        if not email or not type_application:
            return jsonify({"error": "Missing email or type_application"}), 400
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT organizationname, department, is_dphead 
            FROM organizationuser 
            WHERE email = %s
        """, (email,))
        user = cursor.fetchone()
        if not user:
            return jsonify({"error": "User not found"}), 404
        org_name = user['organizationname']
        department = user['department']
        cursor.execute("""
            SELECT filename
            FROM organization_file_uploads
            WHERE organization_name = %s AND department = %s AND type_application = %s
        """, (org_name, department, type_application))

        files = cursor.fetchall()
        result = []
        for file in files:
            original_filename = file['filename']
            if original_filename.lower().endswith('.txt'):
                adjusted_filename = original_filename[:-4] + '.c'
            else:
                adjusted_filename = original_filename

            result.append({"filename": adjusted_filename})

        return jsonify({"files": result}), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()
def process_file_content(code):
    """Extracts included header files from C code."""
    import re
    headers = re.findall(r'#include\s+"([^"]+\.h)"', code)
    return headers

@app.route('/process-cfile', methods=['POST'])
def process_cfile():
    try:
        email = request.args.get('email')
        type_application = request.args.get('type_application')
        filename = request.args.get('filename')

        if not email or not filename or not type_application:
            return jsonify({'error': 'Email, filename, and type_application are required'}), 400

        # Convert `.c` to `.txt` for the file and folder
        if filename.endswith('.c'):
            fname_txt = filename.rsplit('.', 1)[0] + '.txt'
            folder_name = fname_txt  # folder is named after .txt version
        else:
            fname_txt = filename
            folder_name = filename

        # Get org_name and department from DB using email
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("""
            SELECT organizationname, department
            FROM organizationuser
            WHERE email = %s
        """, (email,))
        user = cursor.fetchone()

        if not user:
            return jsonify({'error': 'User not found'}), 404

        org_name = user['organizationname']
        department = user['department']

        # Build full file path
        file_path = os.path.join(
            UPLOAD_FOLDER,
            org_name,
            type_application,
            department,
            folder_name,
            fname_txt
        )

        if not os.path.exists(file_path):
            return jsonify({'error': 'File not found', 'path': file_path}), 404

        with open(file_path, 'r') as file:
            file_content = file.read()

        # Process the content
        result = process_file_content(file_content)

        return jsonify({
            'filename': fname_txt,
            'result': result,
            'message': "All included files indexed successfully."
        }), 200

    except Exception as e:
        return jsonify({'error': f'Internal server error: {str(e)}'}), 500

    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'conn' in locals():
            conn.close()
@app.route('/read-file', methods=['GET'])
def read_uploaded_file():
    try:
        email = request.args.get('email')
        type_application = request.args.get('type_application')
        filename = request.args.get('filename')  # user inputs filename

        if not email or not type_application or not filename:
            return jsonify({'error': 'email, type_application, and filename are required'}), 400

        # Replace .h with .txt
        if filename.lower().endswith('.h'):
            filename = filename[:-2] + '.txt'

        # Get organization and department from DB
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT organizationname, department
            FROM organizationuser
            WHERE email = %s
        """, (email,))
        user = cursor.fetchone()
        cursor.close()
        conn.close()

        if not user:
            return jsonify({'error': 'User not found'}), 404

        org_name = user['organizationname']
        department = user['department']

        # Hardcoded folder "include_txt" before filename
        file_path = os.path.join(
            UPLOAD_FOLDER,
            org_name,
            type_application,
            department,
            "include_txt",
            filename
        )

        if not os.path.isfile(file_path):
            return jsonify({'error': 'File not found', 'path': file_path}), 404

        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()

        return jsonify({
            'filename': filename,
            'content': content
        })

    except Exception as e:
        return jsonify({'error': f'Internal server error: {str(e)}'}), 500

@app.route('/readcfile', methods=['POST'])
def readcfile():
    try:
        email = request.args.get('email')
        type_application = request.args.get('type_application')
        filename = request.args.get('filename')

        if not email or not filename or not type_application:
            return jsonify({'error': 'Email, filename, and type_application are required'}), 400

        # Convert `.c` to `.txt`
        if filename.endswith('.c'):
            fname_txt = filename.rsplit('.', 1)[0] + '.txt'
            folder_name = fname_txt  # folder named after .txt filename
        else:
            fname_txt = filename
            folder_name = filename

        # Get org_name and department for user
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT organizationname, department
            FROM organizationuser
            WHERE email = %s
        """, (email,))
        user = cursor.fetchone()
        cursor.close()
        conn.close()

        if not user:
            return jsonify({'error': 'User not found'}), 404

        org_name = user['organizationname']
        department = user['department']

        # Build full path to the .txt file inside the folder named after the .txt filename
        file_path = os.path.join(
            UPLOAD_FOLDER,
            org_name,
            type_application,
            department,
            folder_name,
            fname_txt
        )

        if not os.path.isfile(file_path):
            return jsonify({'error': 'File not found', 'path': file_path}), 404

        with open(file_path, 'r', encoding='utf-8') as file:
            file_content = file.read()

        return jsonify({
            'filename': fname_txt,
            'result': file_content,
            'message': "All included files indexed successfully."
        }), 200

    except Exception as e:
        return jsonify({'error': f'Internal server error: {str(e)}'}), 500
def extract_enums(c_code):
    enums = {}
    
    # Match both 'typedef enum {...} NAME;' and 'enum NAME {...};'
    enum_pattern = re.compile(
        r"(?:typedef\s+)?enum\s+(\w+)?\s*\{([^}]*)\}\s*(\w+)?\s*;",
        re.DOTALL
    )

    enum_matches = enum_pattern.findall(c_code)

    for enum_name1, body, enum_name2 in enum_matches:
        enum_name = enum_name2 or enum_name1 or "anonymous_enum"
        enum_members = body.strip().split(',')

        value = 0
        enum_dict = {}

        for member in enum_members:
            member = re.sub(r"/\*.*?\*/", "", member)
            member = re.sub(r"//.*", "", member)
            member = member.strip()
            if not member:
                continue

            parts = member.split('=')
            if len(parts) == 2:
                key = parts[0].strip()
                try:
                    value = int(parts[1].strip(), 0)
                except ValueError:
                    continue
            else:
                key = member.strip()

            enum_dict[key] = value
            value += 1

        enums[enum_name] = enum_dict
    return enums
def remove_function_bodies(code):
    """
    Removes all function bodies by replacing them with empty blocks
    to preserve structure without offset mismatches.
    """
    pattern = re.compile(r'(\b[\w\s\*\[\]]+\s+\w+\s*\([^;\)]*\))\s*\{', re.MULTILINE)
    i = 0
    result = ''
    while i < len(code):
        match = pattern.match(code, i)
        if match:
            result += match.group(1) + ' { /* removed */ }'
            i = match.end()
            brace_count = 1
            while i < len(code) and brace_count > 0:
                if code[i] == '{':
                    brace_count += 1
                elif code[i] == '}':
                    brace_count -= 1
                i += 1
        else:
            result += code[i]
            i += 1
    return result
def extract_macros_from_c(c_code):
    macros = []
    lines = c_code.splitlines()

    macro_pattern = re.compile(r'^\s*#define\s+(\w+)(?:\s+(.*))?$')

    for line in lines:
        line_clean = re.sub(r'/\*.*?\*/', '', line)
        line_clean = re.sub(r'//.*', '', line_clean)
        line_clean = line_clean.strip()

        match = macro_pattern.match(line_clean)
        if match:
            name, value = match.groups()
            cleaned_value = value.strip() if value else None
            macros.append((name, cleaned_value))

    return macros
def extract_global_variables(code):
    code = remove_function_bodies(code)

    # Remove unnecessary parts
    code = re.sub(r'#.*', '', code)  # Preprocessor directives
    code = re.sub(r'typedef\s+.*?;', '', code, flags=re.DOTALL)
    code = re.sub(r'(struct|enum|union)\s+\w*\s*\{.*?\};', '', code, flags=re.DOTALL)

    # Regex to capture global variable declarations
    global_var_pattern = re.compile(
        r'^\s*(static\s+)?(const\s+)?(volatile\s+)?(extern\s+)?'   # Storage classes
        r'([\w\s\*]+?)\s+'                                         # Type (e.g., uint16_t)
        r'(\w+)\s*'                                                # Variable name
        r'(\[[^\]]*\])?\s*'                                        # Array part (optional)
        r'(=\s*[^;]+)?;'                                           # Initialization (optional)
        , re.MULTILINE
    )

    matches = global_var_pattern.finditer(code)
    results = []

    for m in matches:
        var_parts = [part for part in m.groups() if part]
        var_declaration = ' '.join(var_parts).strip() + ';'
        results.append(var_declaration)

    return results
@app.route('/local_chat_c_code', methods=['POST'])
def local_chat_c_code():
    try:
        email = request.args.get('email')
        type_application = request.args.get('type_application')
        filename = request.args.get('filename')
        if not email or not filename or not type_application:
            return jsonify({'error': 'Email, filename, and type_application are required'}), 400
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT organizationname, department
            FROM organizationuser
            WHERE email = %s
        """, (email,))
        user = cursor.fetchone()
        cursor.close()
        conn.close()

        if not user:
            return jsonify({'error': 'User not found'}), 404

        org_name = user['organizationname']
        department = user['department']

        if filename.endswith('.c'):
            fname_txt = filename.rsplit('.', 1)[0] + '.txt'
            folder_name = fname_txt  # folder named after .txt filename
        else:
            fname_txt = filename
            folder_name = filename
        file_path = os.path.join(UPLOAD_FOLDER,org_name,type_application,department,folder_name,fname_txt)

        with open(file_path, 'r', encoding='utf-8') as file:
            c_file_content = file.read()

        functions = extract_function_names(c_file_content)
        print("functions",functions)
        return jsonify({'functions': functions})

    except Exception as e:
        return jsonify({'error': str(e)}), 500
def extract_c_function_encoding(code, function_name):
    signature_pattern = re.compile(
        rf'\b[\w\s\*\[\],]+\b{function_name}\s*\([^;]*?\)\s*\{{',
        re.MULTILINE
    )
    match = signature_pattern.search(code)
    
    if not match:
        return None

    start_index = match.start()
    brace_index = code.find('{', match.end() - 1)

    brace_count = 1
    i = brace_index + 1
    while i < len(code) and brace_count > 0:
        if code[i] == '{':
            brace_count += 1
        elif code[i] == '}':
            brace_count -= 1
        i += 1

    return code[start_index:i].strip()
def clean_c_code(c_code):
    c_code = re.sub(r'//.*', '', c_code)
    c_code = re.sub(r'/\*.*?\*/', '', c_code, flags=re.DOTALL)
    c_code = re.sub(r'^\s*#.*$', '', c_code, flags=re.MULTILINE)
    c_code = re.sub(r'\buint(8|16|32|64)_t\b', 'unsigned int', c_code)
    c_code = re.sub(r'\bint(8|16|32|64)_t\b', 'int', c_code)
    c_code = re.sub(r'\b(\d+)u\b', r'\1', c_code)
    c_code = re.sub(r'\bint\s+static\s+const\s+unsigned int\b', 'static const unsigned int', c_code)
    c_code = re.sub(r'\bint\s+static\s+volatile\s+unsigned int\b', 'static volatile unsigned int', c_code)
    return c_code

def extract_function_return_types(c_code):
    # Clean comments and preprocessors
    c_code = re.sub(r'//.*', '', c_code)
    c_code = re.sub(r'/\*.*?\*/', '', c_code, flags=re.DOTALL)
    c_code = re.sub(r'^\s*#.*$', '', c_code, flags=re.MULTILINE)

    # Regex to match return type + function name + args
    func_pattern = re.compile(
        r'\b(?P<return_type>[a-zA-Z_][\w\s\*\d]*?)\s+'
        r'(?P<func_name>[a-zA-Z_]\w*)\s*'
        r'\(([^;]*?)\)\s*{', re.MULTILINE
    )

    results = {}
    for match in func_pattern.finditer(c_code):
        return_type = match.group("return_type").strip()
        #func_name = match.group("func_name").strip()
        #results[func_name] = return_type
    return return_type
def get_var_name_from_declaration(declaration):
    declaration = declaration.split('=')[0].strip()
    declaration = re.sub(r'\[.*?\]', '', declaration)
    tokens = declaration.strip(';').split()
    if tokens:
        return tokens[-1]
    return None
def find_used_identifiers(func_code, all_globals, all_macros, all_enums):
    import re
    # Extract global variable names
    global_var_names = [get_var_name_from_declaration(g) for g in all_globals if get_var_name_from_declaration(g)]
    macro_dict = {m[0]: m[1] for m in all_macros}
    
    # Identify used globals
    used_globals = [v for v in global_var_names if re.search(r'\b' + re.escape(v) + r'\b', func_code)]

    # Identify used macros and values
    used_macros = {}
    for name, val in macro_dict.items():
        if re.search(r'\b' + re.escape(name) + r'\b', func_code):
            used_macros[name] = val

    # Identify used enums and their values
    used_enum_members = {}
    for enum_type, members in all_enums.items():
        # If enum type is mentioned, include all members
        if re.search(r'\b' + re.escape(enum_type) + r'\b', func_code):
            used_enum_members.update(members)
        else:
            for member, value in members.items():
                if re.search(r'\b' + re.escape(member) + r'\b', func_code):
                    used_enum_members[member] = value

    return {
        "used_globals": used_globals,
        "used_macros": used_macros,          # dict of macro name → value
        "used_enums": used_enum_members      # dict of enum member → value
    }
def wrap_c_code(functions_code, global_vars, custom_typedefs=None, constants=None):
    typedefs = {
        'int8_t': 'signed char',
        'uint8_t': 'unsigned char',
        'int16_t': 'short',
        'uint16_t': 'unsigned short',
        'int32_t': 'int',
        'uint32_t': 'unsigned int',
        'tBAT_State':'int',
        'bool': 'int',
        'size_t': 'unsigned int',
        'uintptr_t': 'unsigned int'
    }

    constants = constants or {
        'TOTAL_TEMP_RANGE': '191'
    }

    header = ""
    for name, base in typedefs.items():
        header += f"typedef {base} {name};\n"


    for var in global_vars:
        varname = var.replace("[]", "").strip()
        if varname:  # Only add non-empty variable declarations
              header += f"int {varname};\n"
    return header + "\n" + functions_code
def get_function_params(func_node):
    params = []
    if func_node.decl.type.args:
        for param in func_node.decl.type.args.params:
            if isinstance(param, c_ast.Decl):
                params.append(param.name)
    return params
def get_base_id(node):
    while isinstance(node, (c_ast.ArrayRef, c_ast.StructRef)):
        node = node.name
    return node.name if isinstance(node, c_ast.ID) else None
def analyze_node(node, global_vars, read_globals, written_globals):
    if node is None:
        return

    if isinstance(node, c_ast.Assignment):
        analyze_node(node.rvalue, global_vars, read_globals, written_globals)
        if isinstance(node.lvalue, c_ast.ID):
            if node.lvalue.name in global_vars:
                written_globals.add(node.lvalue.name)
        elif isinstance(node.lvalue, (c_ast.ArrayRef, c_ast.StructRef)):
            base_id = get_base_id(node.lvalue)
            if base_id in global_vars:
                written_globals.add(base_id)
        else:
            analyze_node(node.lvalue, global_vars, read_globals, written_globals)

    elif isinstance(node, c_ast.ID):
        if node.name in global_vars:
            read_globals.add(node.name)

    elif isinstance(node, (c_ast.ArrayRef, c_ast.StructRef)):
        base_id = get_base_id(node)
        if base_id in global_vars:
            read_globals.add(base_id)
        for _, child in node.children():
            analyze_node(child, global_vars, read_globals, written_globals)

    elif isinstance(node, c_ast.Node):
        for _, child in node.children():
            analyze_node(child, global_vars, read_globals, written_globals)


def analyze_globals_in_function(c_code: str, function_name: str, global_vars: list):
    parser = c_parser.CParser()
    ast = parser.parse(c_code)

    func_node = None
    for ext in ast.ext:
        if isinstance(ext, c_ast.FuncDef) and ext.decl.name == function_name:
            func_node = ext
            break

    if not func_node:
        print(f"❌ Function '{function_name}' not found.")
        return {}

    # Extract function parameter names
    param_names = get_function_params(func_node)

    read_globals = set()
    written_globals = set()
    analyze_node(func_node, global_vars, read_globals, written_globals)

    results = {}

    # Classify global variables
    for var in global_vars:
        is_read = var in read_globals
        is_written = var in written_globals
        if is_read and is_written:
            results[var] = "Both"
        elif is_read:
            results[var] = "Input"
        elif is_written:
            results[var] = "Output"
        else:
            results[var] = "Not Used"

    # Classify function parameters (all assumed to be inputs)
    for param in param_names:
        results[param] = "Input"

    return results
def find_stub_functions(c_code):
    c_code = re.sub(r'\b\w+\s+\**(\w+)\s*\([^;{)]*\)\s*\{', '', c_code)
    pattern = r'\b([a-zA-Z_][a-zA-Z0-9_]*)\s*\('
    matches = re.findall(pattern, c_code)
    keywords = {"if", "for", "while", "switch", "return", "sizeof"}
    seen = set()
    stub_calls = []
    for m in matches:
        if m not in seen and m not in keywords:
            seen.add(m)
            stub_calls.append(m)

    return stub_calls
def walk_ast(node, global_vars, stub_funcs, ctx, is_rvalue=False):
    if node is None:
        return

    node_type = type(node)

    if node_type == c_ast.ID:
        if node.name in global_vars:
            if is_rvalue:
                ctx['read'].add(node.name)
            else:
                ctx['write'].add(node.name)

    elif node_type == c_ast.ArrayRef:
        if isinstance(node.name, c_ast.ID) and node.name.name in global_vars:
            if is_rvalue:
                ctx['read'].add(node.name.name)
            else:
                ctx['write'].add(node.name.name)
        walk_ast(node.name, global_vars, stub_funcs, ctx, is_rvalue=True)
        walk_ast(node.subscript, global_vars, stub_funcs, ctx, is_rvalue=True)

    elif node_type == c_ast.Assignment:
        walk_ast(node.rvalue, global_vars, stub_funcs, ctx, is_rvalue=True)
        walk_ast(node.lvalue, global_vars, stub_funcs, ctx, is_rvalue=False)

    elif node_type == c_ast.FuncCall:
        if isinstance(node.name, c_ast.ID):
            fname = node.name.name
            if fname in stub_funcs:
                ctx['called'].add(fname)
                if is_rvalue:
                    ctx['impact_input'].add(fname)
        walk_ast(node.name, global_vars, stub_funcs, ctx, is_rvalue=is_rvalue)
        walk_ast(node.args, global_vars, stub_funcs, ctx, is_rvalue=True)

    elif node_type == c_ast.If:
        walk_ast(node.cond, global_vars, stub_funcs, ctx, is_rvalue=True)
        walk_ast(node.iftrue, global_vars, stub_funcs, ctx, is_rvalue=False)
        walk_ast(node.iffalse, global_vars, stub_funcs, ctx, is_rvalue=False)

    elif node_type in [c_ast.For, c_ast.While, c_ast.DoWhile]:
        walk_ast(node.init, global_vars, stub_funcs, ctx, is_rvalue=False)
        walk_ast(node.cond, global_vars, stub_funcs, ctx, is_rvalue=True)
        walk_ast(node.next, global_vars, stub_funcs, ctx, is_rvalue=False)
        walk_ast(node.stmt, global_vars, stub_funcs, ctx, is_rvalue=False)

    elif node_type == c_ast.BinaryOp:
        walk_ast(node.left, global_vars, stub_funcs, ctx, is_rvalue=True)
        walk_ast(node.right, global_vars, stub_funcs, ctx, is_rvalue=True)

    elif node_type == c_ast.Return:
        walk_ast(node.expr, global_vars, stub_funcs, ctx, is_rvalue=True)

    elif hasattr(node, 'block_items'):
        for child in node.block_items or []:
            walk_ast(child, global_vars, stub_funcs, ctx, is_rvalue=False)

    elif hasattr(node, '__dict__'):
        for attr in node.__dict__.values():
            if isinstance(attr, list):
                for item in attr:
                    walk_ast(item, global_vars, stub_funcs, ctx, is_rvalue)
            else:
                walk_ast(attr, global_vars, stub_funcs, ctx, is_rvalue)
def analyze_globals_and_stubs(code, func_name, global_vars, stub_funcs):
    parser = c_parser.CParser()
    ast = parser.parse(code)

    for ext in ast.ext:
        if isinstance(ext, c_ast.FuncDef) and ext.decl.name == func_name:
            ctx = {'read': set(), 'write': set(), 'called': set(), 'impact_input': set()}
            walk_ast(ext.body, global_vars, stub_funcs, ctx)
            return ctx

    raise ValueError(f"Function '{func_name}' not found in the code.")
def extract_variable_types(c_code: str, variable_names: list) -> dict:
    results = {}
    for var in variable_names:
        # Match types like: static const uint16_t varname[...]
        pattern = rf'(?:(?:static|const|volatile)\s+)*(\w+(?:_t)?)\s+{var}\s*(?:\[.*?\])?'
        match = re.search(pattern, c_code)
        results[var] = match.group(1) if match else "Type not found"
    return results
def clean_c_code1(c_code):
    c_code = re.sub(r'//.*', '', c_code)
    c_code = re.sub(r'/\*.*?\*/', '', c_code, flags=re.DOTALL)
    c_code = re.sub(r'^\s*#.*$', '', c_code, flags=re.MULTILINE)
    c_code = re.sub(r'\buint(8|16|32|64)_t\b', 'unsigned int', c_code)
    c_code = re.sub(r'\bint(8|16|32|64)_t\b', 'int', c_code)

    typedefs = '''
typedef int bool;
typedef unsigned int size_t;
typedef unsigned int uintptr_t;
typedef int tBAT_State;
typedef int enum_EMM_STATE_EEPROM;
typedef int enum_EMM_EEPROM_TRANSFER_STATUS;
typedef int enum_EMM_REQUEST_RESPONSE;

int transferStatus;
unsigned int ADC_VoltagesAverages[10];
int ADC_TEMP;
int ADC_VBAT;

int SERCOM2_I2C_CallbackRegister();
int SERCOM2_I2C_Write();
int SERCOM2_I2C_WriteRead();
void ChangeEepromStateTo(enum_EMM_STATE_EEPROM s);
unsigned char* memcpy(unsigned char* d, unsigned char* s, size_t n);
'''
    return typedefs + "\n" + c_code
def collect_global_vars(ast):
    globals_set = set()
    for ext in ast.ext:
        if isinstance(ext, c_ast.Decl) and not isinstance(ext.type, c_ast.FuncDecl):
            globals_set.add(ext.name)
    return globals_set
def extract_features(func):
    flags = {'has_if': False, 'has_switch': False, 'has_return': False, 'has_assign': False, 'has_math': False , 'has_for': False, 'has_while': False, 'has_do_while': False}

    def visit(node):
        if isinstance(node, c_ast.If):
            flags['has_if'] = True
        elif isinstance(node, c_ast.Switch):
            flags['has_switch'] = True
        elif isinstance(node, c_ast.Assignment):
            flags['has_assign'] = True
        elif isinstance(node, c_ast.BinaryOp) and node.op in ['+', '-', '*', '/', '%', '<', '>', '==']:
            flags['has_math'] = True
        elif isinstance(node, c_ast.Return):
            flags['has_return'] = True
        elif isinstance(node, c_ast.For):
            flags['has_for'] = True
        elif isinstance(node, c_ast.While):
            flags['has_while'] = True
        elif isinstance(node, c_ast.DoWhile):
            flags['has_do_while'] = True

        if isinstance(node, c_ast.Node):
            for _, child in node.children():
                visit(child)

    visit(func.body)
    return flags
def find_globals_in_func(func, global_vars):
    read = set()
    written = set()

    def visit(node):
        if isinstance(node, c_ast.ID):
            read.add(node.name)
        elif isinstance(node, c_ast.Assignment):
            if isinstance(node.lvalue, c_ast.ID):
                written.add(node.lvalue.name)
            visit(node.rvalue)
        elif isinstance(node, c_ast.Node):
            for _, child in node.children():
                visit(child)

    visit(func.body)
    used = read | written
    return (read & global_vars, written & global_vars)

# --- Classify Function ---
def classify_function(func, global_vars):
    name = func.decl.name
    params = func.decl.type.args.params if func.decl.type.args else []

    pointer_params = [p.name for p in params if isinstance(p.type, c_ast.PtrDecl)]
    feature_flags = extract_features(func)
    globals_read, globals_written = find_globals_in_func(func, global_vars)
    is_pure = len((globals_read | globals_written) & global_vars) == 0

    if 'init' in name.lower():
        purpose = "Init"
    elif feature_flags['has_return'] and not (
        feature_flags['has_if'] or feature_flags['has_switch'] or feature_flags['has_math'] or feature_flags['has_assign']
    ):
        purpose = "Getter"
    elif any(word in name.lower() for word in ['callback', 'handler', 'isr']):
        purpose = "Callback"
    elif pointer_params:
        purpose = "Pointer_Computation"
    elif feature_flags['has_if'] or feature_flags['has_switch'] or feature_flags['has_math'] or feature_flags['has_assign'] or feature_flags['has_for'] or feature_flags['has_while'] or feature_flags['has_do_while'] :
        purpose = "Computation"
    else:
        purpose = "Other"

    return  purpose

def analyze_c_code_type(c_code):
    c_code = clean_c_code1(c_code)
    parser = c_parser.CParser()
    ast = parser.parse(c_code)
    global_vars = collect_global_vars(ast)

    results = []
    for ext in ast.ext:
        if isinstance(ext, c_ast.FuncDef):
            results.append(classify_function(ext, global_vars))
    return results
def analyze_c_code_path(code_string):
    matched_lines = []
    result = lizard.analyze_file.analyze_source_code("dummy.c", code_string) if hasattr(lizard, "analyze_file") else lizard.analyze_source_code("dummy.c", code_string)
    for func in result.function_list:
        keywords = ['if', 'else', 'switch', 'case', 'for', 'while', 'do', 'break', 'continue', 'return']
        lines = code_string.split('\n')
        for lineno, line in enumerate(lines, start=1):
            for keyword in keywords:
                if re.search(r'\b' + re.escape(keyword) + r'\b', line):
                    matched_lines.append(line.strip())
                    # print(f"{line.strip()}")
    return matched_lines
def clean_html_output(raw):
    cleaned = re.sub(r'(<br>|</?pre>|</?code>|</?span.*?>|</?div.*?>|`{3,}\w*|\s*`{3,})', '', raw)
    cleaned = html.unescape(cleaned).replace('<br>', '').replace('\\n', '').replace('\\', '')
    if cleaned.startswith('"') and cleaned.endswith('"'):
        cleaned = cleaned[1:-1]
    return cleaned.strip()

def fix_hex_literals(text):
    return re.sub(r'0x[0-9A-Fa-f]+', lambda m: str(int(m.group(0), 16)), text)
from openai import OpenAI
client = OpenAI(api_key=os.getenv("OPENAI_KEY"))
def call_llm(prompt, model="gpt-4o"):
    try:
        response = client.chat.completions.create(
            model=model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.2,
            max_tokens=5000,
        )
        content = response.choices[0].message.content.strip()
        if not content:
            print("LLM response is empty")
        else:
            print("LLM Response:\n", content)
        return content
    except Exception as e:
        print("LLM Call Error:", str(e))
        return None
def replace_enum_keys(data_dict, enum_dict):
    updated_dict = {}
    for k, v in data_dict.items():
        new_key = k
        for enum_name, enum_val in enum_dict.items():
            new_key = new_key.replace(f"[{enum_name}]", f"[{enum_val}]")
        updated_dict[new_key] = v
    return updated_dict
def get_pointer_variables(function_code: str) -> list:
    pointer_vars = []
    code_cleaned = re.sub(r'//.*?$|/\*.*?\*/', '', function_code, flags=re.DOTALL | re.MULTILINE).strip()
    function_header_match = re.match(r'^[\s\S]*?\{', code_cleaned)
    if not function_header_match:
        return []

    function_header = function_header_match.group(0)
    param_list_match = re.search(r'\((.*?)\)', function_header)
    if not param_list_match:
        return []

    param_list = param_list_match.group(1)
    param_declarations = [p.strip() for p in param_list.split(',')]
    for param in param_declarations:
        if '*' in param or '[]' in param:
            match = re.search(r'(\w+)\s*(\[\s*\]|\*+)?\s*(\w+)$', param)
            if match:
                var_name = match.group(3)
                pointer_vars.append(var_name)

    return pointer_vars

def insert_test_cases_to_db(test_cases, functionName, filename, json_used_enums, purpose_value, full_code):
    conn = get_db_connection()
    cursor = conn.cursor()

    delete_query = "DELETE FROM testcaseForC WHERE filename = %s AND function_name = %s"
    cursor.execute(delete_query, (filename, functionName))

    insert_query = """
        INSERT INTO testcaseForC
        (function_name, test_case_id, strub, global_input_variables, expected_output_variables, filename, coverage)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
    """

    inserted_test_cases = []

    for tc in test_cases:
        test_case_id = tc.get('test_case_id', '')
        input_vars = tc.get('input_variables', {})
        stub_funcs = tc.get('stub_functions_used', {})
        output_vars = tc.get('expected_output', {})
        notes = tc.get('notes', '')

        if purpose_value.lower() == "pointer_computation":
            pointer_vars = get_pointer_variables(full_code)
            for var in pointer_vars:
                raw_key = f"{var}[0]"
                if raw_key in input_vars:
                    raw_value = input_vars.pop(raw_key)
                    input_vars[var] = f"target_{var}"
                    input_vars[f"&{var}"] = raw_value
                elif var in input_vars:
                    raw_value = input_vars.pop(var)
                    input_vars[var] = f"target_{var}"
                    input_vars[f"&{var}"] = raw_value

        elif functionName == "ADC_getTemperature":
            temp_table_values = {}
            last_value = None
            for i in range(191):
                key = f"temperatureTable[{i}]"
                if key in input_vars:
                    temp_table_values[key] = input_vars[key]
                    last_value = input_vars[key]
                else:
                    temp_table_values[key] = last_value if last_value is not None else 0
            input_vars = temp_table_values

        output_vars = replace_enum_keys(output_vars, json_used_enums)
        input_vars = replace_enum_keys(input_vars, json_used_enums)
        stub_funcs = replace_enum_keys(stub_funcs, json_used_enums)

        input_str = ', '.join([f"{k}={v}" for k, v in input_vars.items()])
        output_str = ', '.join([f"{k}={v}" for k, v in output_vars.items()])
        stub_str = ', '.join([f"{k}={v}" for k, v in stub_funcs.items()])

        cursor.execute(insert_query, (
            functionName, test_case_id, stub_str, input_str, output_str, filename, notes
        ))

        inserted_test_cases.append({
            "function_name": functionName,
            "test_case_id": test_case_id,
            "stub": stub_str,
            "input": input_str,
            "output": output_str,
            "filename": filename,
            "notes": notes
        })

    conn.commit()
    cursor.close()
    conn.close()
    return inserted_test_cases
def get_function_complexity(code_string):
    """Returns the cyclomatic complexity of a single C function provided as a string."""
    result = lizard.analyze_file.analyze_source_code("dummy.c", code_string)
    
    if result.function_list:
        return result.function_list[0].cyclomatic_complexity
    else:
        return None
def generate_init_test_prompt(functionName, full_code,
                              json_used_enums, json_used_macros,
                              input_vars, output_vars, main_stubs_function):
    if not functionName or not full_code:
        return "Error: Invalid input to prompt generation."
    try:
        if not output_vars:
            output_vars = [functionName]
        stub_functions_list = [f"{stub}()" for stub in main_stubs_function] if main_stubs_function else []
        stub_str = ", ".join(stub_functions_list) if stub_functions_list else "None"
        enum_str = "\n".join([f"- {k}: {v}" for k, v in json_used_enums.items()]) if json_used_enums else "None"
        macro_str = "\n".join([f"- {k}: {v}" for k, v in json_used_macros.items()]) if json_used_macros else "None"
        prompt = f"""
You are an expert in embedded systems.
Generate unit test cases for the initialization function `{functionName}`. Use only actual function logic to verify correct initialization.
📌 **Function Code**:
{full_code}
🔍 **Variables**:
- Input Variables: {input_vars}
- Output Variables: {output_vars}
🔧 **Stub Functions Used**: {stub_str}
🧩 **Used Enums**:
{enum_str}
🔢 **Used Macros**:
{macro_str}
📋 **OUTPUT FORMAT (strict JSON, single output per case)**:
[
  {{
    "test_case_id": "tc1.x",
    "input_variables": {{
      "VAR_NAME": test_value
    }},
    "stub_functions_used": {{
      "StubFunctionName()": return_value
    }},
    "expected_output": {{
      "VAR_NAME": "ENUM_OR_MACRO_NAME"
    }},
    "notes": "What this test case is verifying"
  }}
]
👉 **Important**:
- Use only symbolic enum/macro names in `expected_output` values.
- Use symbolic names (e.g., `ENUM_NAME`) in keys if accessing arrays or indexed variables.
- Use actual constant values (e.g., 3723) in values.
- Combine multiple output validations in a single test case if logic is unconditional.
- No placeholder values—use only real values derived from the function logic
"""
        return prompt.strip()

    except Exception as e:
        return f"Prompt generation error: {str(e)}"
def generate_getter_test_prompt(functionName, full_code,
                                json_used_enums, json_used_macros,
                                input_vars, output_vars, main_stubs_function):
    if not functionName or not full_code:
        return "Error: Invalid input to prompt generation."

    try:
        # Fallback if output_vars are missing
        if not output_vars:
            output_vars = [functionName]

        # Format stub functions
        stub_functions_list = [f"{stub}()" for stub in main_stubs_function] if main_stubs_function else []
        stub_str = ", ".join(stub_functions_list) if stub_functions_list else "None"

        # Format enums and macros
        enum_str = "\n".join([f"- {k}: {v}" for k, v in json_used_enums.items()]) if isinstance(json_used_enums, dict) else "None"
        macro_str = "\n".join([f"- {k}: {v}" for k, v in json_used_macros.items()]) if isinstance(json_used_macros, dict) else "None"

        # Prompt construction
        prompt = f"""
🧠 **Role**: You are an expert embedded systems engineer specialized in C unit testing.

🎯 **Objective**: Write **value-focused and boundary-covering** unit test cases for the **Getter-type** function `{functionName}`. Ensure correctness and **100% coverage** (min, max, just-below, just-above, mid).

📌 **Function Code**:
{full_code}

🔍 **Variable Roles**:
- Input Variables: {input_vars}
- Output Variables: {output_vars}

🔧 **Stub Functions Used**: {stub_str}

🧩 **Used Enums**:
{enum_str}

🔢 **Used Macros**:
{macro_str}

📋 **Output Format (STRICT JSON ONLY)**:
[
  {{
    "test_case_id": "tc1.x",
    "input_variables": {{
      "VAR_NAME": test_value
    }},
    "stub_functions_used": {{
      "StubFunctionName()": return_value
    }},
    "expected_output": {{
      "VAR_NAME": "EXPECTED_ENUM_OR_VALUE"
    }},
    "notes": "What this test case is verifying"
  }}
]

⚠️ **IMPORTANT RULES**:
- Return only the JSON array, **no markdown, no extra text**.
- Use **symbolic names** for any enum or macro in `expected_output`.
-Use symbolic names (e.g., `ENUM_NAME`) in keys if accessing arrays or indexed variables.
- If input or output is enum-based, use the symbolic enum name in JSON.
- Do **not** use array lists like `[0, 32767, 0]`.  
- Include min, max, just-above-min, just-below-max, and mid values.
"""
        return prompt.strip()

    except Exception as e:
        return f"Prompt generation error: {str(e)}"
def generate_computation3_test_prompt(functionName, full_code, json_used_enums, json_used_macros,
                                      input_vars, output_vars, main_stubs_function,
                                      complexity, type_info, path):
    output_name = output_vars if output_vars else [functionName]

    return f"""
You are an AI C unit test generator that simulates GCC behavior and generates valid, explainable unit test cases.

---

### Given:

- A C function: `{functionName}`
- {full_code}
- Used enums: {json_used_enums}
- Used macros: {json_used_macros}
- Input variables: {input_vars}
- Output variables: {output_vars}
- Stubbed functions: {main_stubs_function}
- Complexity level: {complexity}
- Type info and path: {type_info}


---

### 🔍 Extracted Control Flow Paths for MC/DC:

Apply Modified Condition/Decision Coverage to these conditions{path}:
🚦 Test Case Strategy:

1. Generate MC/DC test cases for each condition above.
2. Apply Boundary Value Analysis (BVA) to numeric input variables and thresholds.
2. In addition to `{complexity}` base test cases, also generate:
   - ✅ 1 test case with **minimum return value** of stub `{main_stubs_function} of min {type_info}`
   - ✅ 1 test case with **maximum return value** of stub `{main_stubs_function}of maximum {type_info}`

---

### 📥 Input Array Usage:
- Use **only relevant indices**, e.g., `temperatureTable[1]`
- ❌ Do not print or show full arrays

### 📤 Output Array Usage:
- Always index array outputs explicitly, e.g., `ADC_VoltagesAverages[0]`
- Use `"*none*"` for outputs that remain unchanged
- ❌ Do not include static or internal variables unless they are listed in the output

---

### 🧪 Test Case Format (Single Key Explanation)

Each test case should be returned in this structure:

📤 **STRICT OUTPUT FORMAT — JSON ONLY (NO TEXT)**:
[
 {{
    "test_case_id": "tcX.X",
    "input_variables": {{
      "varName": value,
      "arrayName[index]": value
    }},
    "expected_output": {{
      "VAR_NAME": expected_value,
      "ARRAY_NAME[0]": final_result_or_none
    }}

    "stub_functions_used": {{
      "StubFunction()": return_value
    }},
    "notes": "This test checks [condition]. The input values are chosen to [reason]. This ensures coverage of [MC/DC or BVA]."
 }}
]
**✅ Only include expected_output values listed in {output_vars}is empty, use the {functionName} as the key in expected_output.**
"""
def generate_computation1_test_prompt(functionName, full_code, json_used_enums, json_used_macros,
                                      input_vars, output_vars, main_stubs_function, complexity, type_info, path):
    output_name = output_vars if output_vars else [functionName]
    return f"""
You are an AI test generator. You act as a C compiler (specifically GCC). Given a C function’s code and its metadata, generate exhaustive, strictly correct more than {complexity}+2 unit test cases for the C function `{functionName}` in JSON format.

Rules:
- Use symbolic enum names in outputs and branches where applicable (e.g., "cAT_OVERVOLTAGE"). No numeric literals.
- If function returns bool, use 1 for true and 0 for false.

📏 SWITCH / ENUM Coverage:
- Cover all SWITCH cases and exactly one DEFAULT case using an invalid enum (not listed in used_enums).
- For the default case:
  - Use an invalid enum value (e.g., 99).
  - Clearly state in notes that default case was entered and output remained unchanged.
  - If default does nothing, set `"*none*"` in `expected_output`.

📥 Stub Function Handling:
- Treat stub return values as inputs.
- For stub accumulation (e.g., averaging), simulate multiple calls (e.g., 8 iterations).
- ✅ Simulate overflow using correct fixed-width C semantics:
  - `uint16_t` → wraps at 65536
  - `uint8_t` → wraps at 256
- Show step-by-step calculations:
  - `total = value * count`
  - `wrapped = total % MAX_VALUE` (e.g., 524280 % 65536 = 65528)
  - Then apply logic (e.g., average = wrapped / count)
- ❌ Do NOT approximate or round — use exact integer result
- Include intermediate values and final result in `notes`

📌 Example:
If stub returns 65535 and loop runs 8 times:
  - total = 65535 * 8 = 524280
  - wrapped = 524280 % 65536 = 65528
  - average = 65528 / 8 = 8191
  - So expected_output = 8191

📤 If any output variable is not modified during execution, set its value to "*none*" in `expected_output`.

🔶 Boundary Testing:
Generate 2 additional test cases beyond {complexity} base cases:
1. One with minimum return value of stub `{main_stubs_function}`
2. One with maximum return value

🚫 Do not use `static`, `static volatile`, or internal-scope variables unless listed in input_vars or output_vars.

🧾 Inputs Provided As:
- "functionName": `{functionName}`
- "functionCode": ```{full_code}```
- "input_vars": `{input_vars}`
- "output_vars": `{output_vars}`
- "stub_functions": `{main_stubs_function}`
- "used_macros": `{json_used_macros}`
- "used_enums": `{json_used_enums}`
- "varriable datatype": `{type_info}`

🧪 Cover:
- Boundary Value Analysis (BVA)
- Equivalence Partitioning
- Negative Testing / Robustness
- Condition Coverage
- Branch/Decision Coverage
- Line Coverage
- Modified Condition/Decision Coverage (MC/DC)
- Path Coverage {path}
- Integer Overflow

📥 Input Array Usage:
- Use only relevant indices (e.g., temperatureTable[1])
- Do not show full arrays

📤 Output Array Usage:
- Index all array outputs explicitly (e.g., ADC_VoltagesAverages[0])
- Use "*none*" if unchanged
- Do not show internal or static variables unless listed

📝 Notes:
- Clearly explain condition(s) covered
- Show stub calls count: e.g., cnt = 8
- Explain overflow: e.g., 65535 * 8 = 524280 → 65528 (uint16_t wrap) → avg = 8191
- Show each step of logic and how outputs are derived
- Mention resets or condition triggers

📤 Output Format (Strict JSON only):
[
  {{
    "test_case_id": "tc1.x",
    "input_variables": {{
      "VAR_NAME": value,
      "STRUCT_NAME.field": value,
      "ARRAY_NAME[0]": value
    }},
    "stub_functions_used": {{
      "StubFunctionName()": return_value
    }},
    "notes": "Explain condition hit, stub call count, accumulation, wrapping (e.g., 524280 % 65536 = 65528), and division step (e.g., 65528 / 8 = 8191). Include reset behavior if triggered.",
    "expected_output": {{
      "VAR_NAME": expected_value,
      "ARRAY_NAME[0]": final_result_or_none
    }}
  }}
]

⚠️ Output only valid JSON, no markdown or extra explanation.
✅ Only show input_variables listed in {input_vars}
Use it internally (but do not show it in the input/output)
In the "notes", clearly explain how this variable was derived from the official input/stub, and how it contributed to the final output in notes also explain each and evey step during excution
while excuting each step or condition make sure stub function taken Boundary Value Analysis
✅ Only include expected_output values listed in {output_vars}is empty, use the {functionName} as the key in expected_output.
⚠️ If any other variable (like gtatic/internal) is used inside the function to compute the output
"""
def generate_callback_test_prompt(functionName, full_code,
                                     json_used_enums, json_used_macros,
                                     input_vars, output_vars, main_stubs_function,complexity):
    if not functionName or not full_code:
        return "Error: Invalid input to prompt generation."

    try:
        # Fallback if output_vars are missing
        if not output_vars:
            output_vars = [functionName]

        # Format stub functions
        stub_functions_list = [f"{stub}()" for stub in main_stubs_function] if main_stubs_function else []

        # Format enums and macros
        enum_str = "\n".join([f"- {k}: {v}" for k, v in json_used_enums.items()]) if json_used_enums else "None"
        macro_str = "\n".join([f"- {k}: {v}" for k, v in json_used_macros.items()]) if json_used_macros else "None"

        # Prompt construction
        prompt = f"""
Generate strictly correct and logically accurate unit test cases for the function {functionName}.
Create exhaustive and comprehensive unit test cases for the function `{functionName}` using its actual internal logic. Your test cases must guarantee:
- ✅ **Full branch and loop coverage**
- ✅ **Coverage of all switch-case or conditional paths**
- ✅ **Correctness of computation (division, comparisons, overflows)**
- ✅ **All boundary and corner cases are tested**
-if pointer create anthor column name adress 

Generate at least {complexity} distinct unit test cases.

📌 **Function Code**:
{full_code}

🔍 **Variable Roles**:
- Input Variables: {input_vars}
- Output Variables: {output_vars}

🔧 **Stub Functions Used**:
{stub_functions_list}

🧩 **Used Enums**:
{enum_str}

🔢 **Used Macros**:
{macro_str}

📏 **Testing Guidelines**:
- Use values at **minimum, maximum, midpoint**, and just-above/below threshold (e.g., boundary ±1).
- If a function uses arrays or loops, test **start, mid, and end indexes**.
- Include **edge scenarios** like:
  - Overflow or division by 0 (if applicable)
  - All if-else branches
  - `for`, `while`, `switch` coverage
  - Stub return edge cases (min/max)
- Use symbolic enum names instead of numeric literals (e.g., `"BAT_OVERVOLTAGE"`)
- If the function returns `bool`, use `1` for true and `0` for false.
✅ Task:
Generate at least {complexity} logically correct and distinct unit test cases.
Test cases must use realistic values and correctly compute expected output using actual function logic.
the function has complex strurure that has for loop  and if else condition please understand the logic carefully while genrating exaustive testcases
📏 Array Usage:
When arrays (e.g., temperatureTable[i]) are used:
- Provide values only at the accessed indices (like i and i-1).
- Stub function return values must reflect boundary and typical cases.
- Expected outputs must reflect the exact branch taken in the logic.

👉 Ensure test values match actual types. Do not leave placeholders or use generic strings like 'value'.



📤 **STRICT OUTPUT FORMAT (JSON ONLY — NO TEXT, NO EXPLANATION):**
[
  {{
    "test_case_id": "tc1.x",
    "input_variables": {{
      "VAR_NAME": test_value,
      "ARRAY_NAME[adc_temp]": value,
      "ARRAY_NAME[0]": value
    }},
    "stub_functions_used": {{
      "StubFunctionName()": return_value
    }},
    "expected_output": {{
      "VAR_NAME": test_value,
      "ARRAY_NAME[adc_temp]": value
    }},
    "notes": "show step how come output"
  }}
]

👉 Ensure test values match the actual variable type. Do not leave placeholders or use generic strings like 'value'.
-befor finalizing testcases make sure that expected_output value is correct for given input
"""

        return prompt.strip()

    except Exception as e:
        return f"Prompt generation error: {str(e)}"
def generate_computationPointer_test_prompt(functionName, full_code, json_used_enums, json_used_macros, input_vars, output_vars, main_stubs_function):
    if not functionName or not full_code:
        return "Error: Invalid input to prompt generation."

    try:
        # Fallback for missing output variables
        if not output_vars:
            output_vars = [functionName]

        # Format stub functions
        stub_functions_list = [f"{stub}()" for stub in main_stubs_function] if main_stubs_function else []

        # Format enums and macros
        enum_str = "\n".join([f"- {k}: {v}" for k, v in json_used_enums.items()]) if json_used_enums else "None"
        macro_str = "\n".join([f"- {k}: {v}" for k, v in json_used_macros.items()]) if json_used_macros else "None"

        # Detect pointer-based input variables
        pointer_inputs = [var for var in input_vars if "*" in str(var) or "rawData" in str(var) or "buffer" in str(var)]

        pointer_guideline = ""
        if pointer_inputs:
            pointer_guideline = f"""
- If an input variable is a pointer (e.g., `{pointer_inputs[0]}`), assume **single element access** by default (`{pointer_inputs[0]}[0]`), unless `bufferLength > 1`.
- Do not treat as full array unless explicitly required. Focus on first element (e.g., `rawData[0]`) for most test cases.
"""

        prompt = f"""
Generate strictly correct and logically accurate unit test cases for the function `{functionName}`.
Create exhaustive and comprehensive unit test cases using actual logic. Guarantee:
- ✅ **Full branch and loop coverage**
- ✅ **Switch/if/else path coverage**
- ✅ **Boundary and overflow handling**

📌 **Function Code**:
{full_code}

🔍 **Variable Roles**:
- Input Variables: {input_vars}
- Output Variables: {output_vars}

🔧 **Stub Functions Used**:
{stub_functions_list}

🧩 **Used Enums**:
{enum_str}

🔢 **Used Macros**:
{macro_str}

📏 **Testing Guidelines**:
- Use values at **min, max, mid**, ±1 from boundary
- Cover if/else, loop, and all enum return branches
- Use enum names (not literals) like `"BAT_OVERVOLTAGE"` if enum is returned or used
- Use `1` for `true`, `0` for `false` if bool is returned
- Use flat keys in outputs (e.g., `Struct.member`)
-if stub function return enum  Use symbolic enum names instead of numeric literals (e.g., "BAT_OVERVOLTAGE")
-if input function type enum  Use symbolic enum names instead of numeric literals (e.g., "BAT_OVERVOLTAGE")
-if output function type enum  Use symbolic enum names instead of numeric literals (e.g., "BAT_OVERVOLTAGE")
{pointer_guideline}
📏 **Pointer & Array Usage**:
- If input uses buffer like `rawData`, by default access only `rawData[0]`
- If function uses arrays like `table[i]`, test index i and i±1 only
- Stub return values must reflect edge cases (min, max, invalid, etc.)

👉 Ensure test values match actual types. Avoid placeholders like "value".

📤 **STRICT OUTPUT FORMAT — JSON ONLY (NO TEXT)**:
[
  {{
    "test_case_id": "tc1.x",
    "input_variables": {{
      "VAR_NAME": test_value,
      "ARRAY_NAME[0]": value
    }},
    "stub_functions_used": {{
      "StubFunctionName()": return_value
    }},
    "expected_output": {{
      "Struct.member": value
    }},
    "notes": "show step how come output"
  }}
]
- Make sure expected_output matches actual computation.
"""

        return prompt.strip()

    except Exception as e:
        return f"Prompt generation error: {str(e)}"

@app.route('/local_chat_c_code1', methods=['POST'])
def local_chat_c_code1():
    try:
        email = request.args.get('email')
        type_application = request.args.get('type_application')
        filename = request.args.get('filename')
        functionName = request.args.get('functionName')
        if not email or not filename or not type_application:
            return jsonify({'error': 'Email, filename, and type_application are required'}), 400
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT organizationname, department
            FROM organizationuser
            WHERE email = %s
        """, (email,))
        user = cursor.fetchone()
        cursor.close()
        conn.close()

        if not user:
            return jsonify({'error': 'User not found'}), 404

        org_name = user['organizationname']
        department = user['department']

        if filename.endswith('.c'):
            fname_txt = filename.rsplit('.', 1)[0] + '.txt'
            folder_name = fname_txt  # folder named after .txt filename
        else:
            fname_txt = filename
            folder_name = filename
        file_path = os.path.join(UPLOAD_FOLDER,org_name,type_application,department,folder_name,fname_txt)

        with open(file_path, 'r', encoding='utf-8') as file:
            c_file_content = file.read()
        header_files = process_file_content(c_file_content)
        print("header_files",header_files)  # List of header filenames
        header_contents = ""
        file_path = os.path.join(
            UPLOAD_FOLDER,
            org_name,
            type_application,
            department,
            "include_txt",
            # filename
        )
        for header_file in header_files:
            header_path = os.path.join(file_path, header_file)
            if not os.path.exists(header_path):
                header_file_txt = header_file.replace('.h', '.txt')
                header_path = os.path.join(file_path, header_file_txt)
                if os.path.exists(header_path):
                    with open(header_path, 'r') as hf:
                       header_contents += hf.read() + "\n"
                       print("header_contents",header_contents)
        code = header_contents + c_file_content
        enums_found = extract_enums(code)
        macros = extract_macros_from_c(c_file_content)
        print("macros",macros)
        global_vars = extract_global_variables(c_file_content)
        print("global_vars",global_vars)

        func_code = extract_c_function_encoding(c_file_content, functionName)
        full_code = clean_c_code(func_code)
        functio_return_type = extract_function_return_types(full_code)
        allowed = {'int8_t', 'uint8_t', 'int16_t', 'uint16_t', 'int32_t', 'uint32_t', 'void','int'}
        functio_return_type = [None if functio_return_type in allowed else functio_return_type]

        result = find_used_identifiers(func_code, global_vars, macros, enums_found)
        used_enums = result['used_enums']
        used_macros = result['used_macros']
        used_globals = result['used_globals']

        full_c_code = wrap_c_code(full_code, used_globals, functio_return_type)

        variableroles = analyze_globals_in_function(full_c_code, functionName, used_globals)
        stub_funcs = find_stub_functions(full_code)

        MOCK_TYPEDEFS = """
            typedef int int8_t;
            typedef int int16_t;
            typedef unsigned int uint8_t;
            typedef int tBAT_State;
            typedef int bool;
            typedef unsigned int size_t;
            typedef unsigned int uintptr_t;
        """
        full_code_stub = MOCK_TYPEDEFS + full_code
        ctx = analyze_globals_and_stubs(full_code_stub, functionName, json.dumps(used_globals), stub_funcs)
        main_stubs_function = ctx['impact_input']

        input_vars, output_vars = [], []
        for var, role in variableroles.items():
            if role.lower() == "input":
                input_vars.append(var)
            elif role.lower() == "output":
                output_vars.append(var)
            elif role.lower() == "both":
                input_vars.append(var)
                output_vars.append(var)

        type_info = extract_variable_types(c_file_content, list(set(input_vars + output_vars)))
        purpose_value = analyze_c_code_type(func_code)
        purpose_value = purpose_value[0] if isinstance(purpose_value, list) and purpose_value else ""
        path = analyze_c_code_path(full_code)
        prompt2 = None
        if purpose_value.lower() == "init":
            prompt2 = generate_init_test_prompt(functionName, func_code, used_enums, used_macros, input_vars, output_vars, main_stubs_function)
        elif purpose_value.lower() == "getter":
            prompt2 = generate_getter_test_prompt(functionName, func_code, used_enums, used_macros, input_vars, output_vars, main_stubs_function)
        elif purpose_value.lower() == "computation":
            if functionName == "ADC_getTemperature":
               complexity = get_function_complexity(full_code)
               path = analyze_c_code_path(full_code)
               prompt2 = generate_computation3_test_prompt(functionName, func_code, used_enums, used_macros, input_vars, output_vars, main_stubs_function, complexity, type_info, path)
            else:
               complexity = get_function_complexity(full_code)
               path = analyze_c_code_path(full_code)
               prompt2 = generate_computation1_test_prompt(functionName, func_code, used_enums, used_macros, input_vars, output_vars, main_stubs_function, complexity, type_info, path)
        elif purpose_value.lower() == "callback":
            complexity = get_function_complexity(full_code)
            prompt2 = generate_callback_test_prompt(functionName, func_code, used_enums, used_macros, input_vars, output_vars, main_stubs_function, complexity)
        elif purpose_value.lower() == "pointer_computation":
            complexity = get_function_complexity(full_code)
            prompt2 = generate_computationPointer_test_prompt(functionName, func_code, used_enums, used_macros, input_vars, output_vars, main_stubs_function)

        if not prompt2:
            return jsonify({'error': 'Function purpose not recognized'}), 400

        test_case_output = call_llm(prompt2)
        cleaned = clean_html_output(test_case_output)
        cleaned = fix_hex_literals(cleaned)

        try:
            test_cases = json.loads(cleaned)
        except json.JSONDecodeError as e:
            return jsonify({'error': f'❌ Failed to parse test case JSON: {str(e)}'}), 400

        inserted_test_cases = insert_test_cases_to_db(
            test_cases, functionName, filename, used_enums, purpose_value, full_code
        )
        formatted_response = {
                         "functio_Name":functionName,
                         "func_code":func_code,
                         "used_enums": used_enums,
                         "used_macros": used_macros,
                         "input_vars": input_vars,
                         "output_vars": output_vars,
                         #"complexity":complexity,
                         # "path":path,
                         "type_info":type_info,
                         "stub_functions": list(main_stubs_function) if isinstance(main_stubs_function, set) else main_stubs_function,
                         "function_purpose": purpose_value
        }
        return jsonify({
            "functio_Name": functionName,
            "used_enums": used_enums,
            "used_macros": used_macros,
            "input_vars": input_vars,
            "output_vars": output_vars,
            "stub_functions": list(main_stubs_function) if isinstance(main_stubs_function, set) else main_stubs_function,
            "function_purpose": purpose_value,
            'FinalResponse': cleaned,
            'response': formatted_response,
            'prompt2': prompt2,
            'function_code': full_code,
            'total_testcases': len(inserted_test_cases),
            #'inserted_testcases': inserted_test_cases
        })

    except Exception as e:
        print("Exception in /local_chat_c_code1:\n", traceback.format_exc())
        return jsonify({'error': f'Unexpected error: {str(e)}'}), 500
    
    
    
    
def parse_var_string1(var_string):
    try:
        if not var_string or var_string.strip().lower() == 'none':
            return [], []

        if 'return' in var_string.lower():
            var_string = var_string.split('return', 1)[-1].strip()

        var_names = []
        var_values = []

        items = [item.strip() for item in var_string.split(',') if item.strip()]
        for item in items:
            if ':' in item:
                name, value = item.split(':', 1)
                var_names.append(name.strip())
                var_values.append(value.strip())
            elif '=' in item:
                name, value = item.split('=', 1)
                var_names.append(name.strip())
                var_values.append(value.strip())
            else:
                var_names.append(item.strip())
                var_values.append('')

        return var_names, var_values
    except Exception as e:
        return [], []




def parse_var_string2(var_string):
    try:
        if not var_string or var_string.strip().lower() == 'none':
            return [], []

        var_names = []
        var_values = []

        items = [item.strip() for item in var_string.split(',') if item.strip()]
        for item in items:
            if ':' in item:
                name, value = item.split(':', 1)
            elif '=' in item:
                name, value = item.split('=', 1)
            else:
                name, value = item.strip(), ''
            var_names.append(name.strip())
            var_values.append(value.strip())

        return var_names, var_values
    except Exception as e:
        return [], []


def parse_strub(strub_str):
    if not strub_str:
        return [], []

    entries = [entry.strip() for entry in strub_str.split(',')]
    headers = []
    values = []

    for entry in entries:
        if '=' in entry:
            left, right = entry.split('=', 1)
            headers.append(left.strip())
            values.append(right.strip())
        else:
            headers.append(entry.strip())
            values.append('')  # No value, just a call
    return headers, values

@app.route('/showtestcase_table', methods=['POST'])
def show_testcase_table():
    try:
        filename = request.args.get('filename')
        print("@@@@",filename)
        functionName = request.args.get('functionName')
        print("functionName",functionName)
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        query = """
        SELECT function_name, test_case_id,strub, global_input_variables, expected_output_variables,coverage
        FROM testcaseForC WHERE filename = %s AND function_name = %s
        """
        cursor.execute(query, (filename,functionName))
        rows = cursor.fetchall()
        print("rows",rows)
        cursor.close()
        connection.close()

        function_groups = defaultdict(list)
        for row in rows:
            test_case_entry = {
                'test_case_id': row['test_case_id'],
                'strub': row['strub'],
                'global_input_variables': row['global_input_variables'],
                'expected_output_variables': row['expected_output_variables'],
                'notes':row['coverage']
            }
            function_groups[row['function_name']].append(test_case_entry)

        table_data = {}
        for func, cases in function_groups.items():
            rows_data = []
            for case in cases:
                input_headers, input_values = parse_var_string1(case['global_input_variables'])
                output_headers, output_values = parse_var_string2(case['expected_output_variables'])
                strub_headers, strub_values = parse_strub(case['strub'])
          
                row_entry = {
                    'test_case_id': case['test_case_id'],
                    'strub_headers': strub_headers,
                    'strub_values': strub_values,
                    'input_headers': input_headers,
                    'input_values': input_values,
                    'notes':case['notes']
                }

                if output_headers or output_values:
                    row_entry['output_headers'] = output_headers                    
                    row_entry['output_values'] = output_values

                rows_data.append(row_entry)
            table_data[func] = rows_data
            print("table_data",table_data)
            #session['table_data'] =table_data
        return jsonify(table_data)

    except Exception as e:
        return jsonify({'error': str(e)}), 500


UPLOAD_FOLDER5 = 'D:/LatestSamsanvad/uploaded_files'
# ALLOWED_EXTENSIONS = {'csv', 'xlsx'}
ALLOWED_EXTENSIONS = {'pdf', 'docx', 'txt', 'xlsx', 'xls', 'csv', 'pptx'}

app.config['UPLOAD_FOLDER5'] = UPLOAD_FOLDER5
EXCEL_DIR = os.path.join(UPLOAD_FOLDER5, '.excel')
CSV_DIR = os.path.join(UPLOAD_FOLDER5, '.csv')
def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route('/upload_excel_folder', methods=['POST'])
def upload_excel_folder():
    if 'files' not in request.files:
        return jsonify({'error': 'No file part in request'}), 400

    files = request.files.getlist('files')

    saved_files = []
    for file in files:
        if file and allowed_file(file.filename):
            filename = secure_filename(os.path.basename(file.filename))
            save_path = os.path.join(app.config['UPLOAD_FOLDER5'], filename)
            file.save(save_path)
            saved_files.append(filename)

    if not saved_files:
        return jsonify({'message': 'No valid .csv or .xlsx files uploaded'}), 400

    return jsonify({'message': 'Files uploaded successfully', 'files': saved_files}), 200


BASE_DIR = 'D:/LatestSamsanvad/uploaded_files'
def extract_stub_repeat_count(note: str) -> int:
    """
    Extracts repeat count based on stub function behavior from test note.
    Matches patterns like 'after 8 calls', 'accumulate ... over 8 calls', or 'X * 8 = Y'
    """
    patterns = [
        r"After (\d+) calls",
        r"reaches (\d+), triggering",        # ADC_sampleCnt reaches 8
        r"\* (\d+) =",                       # 65535 * 8 = ...
        r"over (\d+) calls",                 # accumulate ... over 8 calls
    ]
    for pattern in patterns:
        match = re.search(pattern, note)
        if match:
            return int(match.group(1))
    return 1
BASE_DIR = "/home/ec2-user/samsanvad/Dummy_Export"
UPDATED_DIR = "/home/ec2-user/samsanvad/Dummy_Export2"

def transform_test_case_id(original_id):
    if isinstance(original_id, str) and original_id.startswith("tc1.") and '.' in original_id:
        try:
            parts = original_id[2:].split(".")  # remove 'tc' → ['1', '2']
            if parts[1] == "1":
                return original_id  # keep tc1.1 unchanged
            if parts[0] == "1" and parts[1].isdigit():
                return f"tc{parts[1]}.1"
        except:
            pass
    return original_id
@app.route('/get_function_files', methods=['GET'])
def get_function_files():
    try:
        function_name = request.args.get('function_name')
        file_types = request.args.get('file_type', '')
        filename = request.args.get('filename')  # Required to filter database

        if not function_name or not file_types or not filename:
            return jsonify({'error': 'Missing function_name, file_type or filename'}), 400

        # === Load fresh data from DB ===
        from collections import defaultdict

        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        query =""" 
        SELECT function_name, test_case_id, strub, global_input_variables, expected_output_variables, coverage
        FROM testcaseForC WHERE filename = %s AND function_name = %s
        """
        cursor.execute(query, (filename, function_name))
        rows = cursor.fetchall()
        cursor.close()
        connection.close()

        table_data = []
        for row in rows:
            input_headers, input_values = parse_var_string1(row['global_input_variables'])
            output_headers, output_values = parse_var_string2(row['expected_output_variables'])
            strub_headers, strub_values = parse_strub(row['strub'])

            test_case = {
                'test_case_id': row['test_case_id'],
                'strub_headers': strub_headers,
                'strub_values': strub_values,
                'input_headers': input_headers,
                'input_values': input_values,
                'notes': row['coverage']
            }

            if output_headers or output_values:
                test_case['output_headers'] = output_headers
                test_case['output_values'] = output_values

            table_data.append(test_case)

        file_types = [ftype.strip().lower() for ftype in file_types.split(',')]
        files_to_send = []

        existing_ids = set()
        wb, val_sheet, prop_sheet = None, None, None
        excel_path = os.path.join(BASE_DIR, f"{function_name}.xlsx")
        if 'xlsx' in file_types and os.path.exists(excel_path):
            wb = openpyxl.load_workbook(excel_path)
            val_sheet = wb["Values"]
            prop_sheet = wb["Properties"]
            for row in val_sheet.iter_rows(min_row=4, values_only=True):
                if row and row[0]:
                    existing_ids.add(row[0].strip())

        # === Determine suffix for new test_case_ids ===
        suffix = 2
        renumbered_tests = []
        for test in table_data:
            base_id = test.get("test_case_id", "").rsplit('.', 1)[0]
            new_id = f"{base_id}.{suffix}"
            while new_id in existing_ids:
                suffix += 1
                new_id = f"{base_id}.{suffix}"
            new_test = test.copy()
            new_test["test_case_id"] = new_id
            renumbered_tests.append(new_test)
            existing_ids.add(new_id)
            suffix += 1

	# === Generate row based on roles and headers ===
        def get_value_row(test, headers, roles):
            #row = [test.get("test_case_id", "")]
            test["test_case_id"] = transform_test_case_id(test["test_case_id"])
            row = [test["test_case_id"]]

            input_data = dict(zip(test.get("input_headers", []), test.get("input_values", [])))
            stub_data = dict(zip(test.get("strub_headers", []), test.get("strub_values", [])))
            raw_output_data = dict(zip(test.get("output_headers", []), test.get("output_values", [])))
            output_data = {k.replace("()", "").strip(): v for k, v in raw_output_data.items()}

            for idx, col in enumerate(headers[1:], start=1):
                #test["test_case_id"] = transform_test_case_id12(test["test_case_id"])
                #test["test_case_id"] = [transform_test_case_id(tid) for tid in test_ids]
                role = roles[idx].strip().lower() if idx < len(roles) else ''
                clean_col = col.replace("()", "").strip()

                val = ''
                if role == 'i':
                    if col in stub_data:
                        val = stub_data[col]
                    elif col in input_data:
                        val = input_data[col]
                    else:
                         val = '*none*' 
                elif role == 'o':
                    if clean_col in output_data:
                        val = output_data[clean_col]

                row.append(val if val is not None else '')
            return row
        # === Excel Writing ===
        if 'xlsx' in file_types and wb:
            headers = [cell.value for cell in val_sheet[1]]
            roles = [cell.value for cell in val_sheet[2]]
            template_val_alignment = {}
            if val_sheet.max_row >= 3:
                for idx, cell in enumerate(val_sheet[3], start=1):
                    if cell and cell.alignment:
                           template_val_alignment[idx] = copy(cell.alignment)
            for test in renumbered_tests:
                val_sheet.append(get_value_row(test, headers, roles))
                new_row = list(val_sheet.iter_rows(min_row=val_sheet.max_row, max_row=val_sheet.max_row))[0]
                for idx, cell in enumerate(new_row, start=1):
                    if idx in template_val_alignment:
                         cell.alignment = copy(template_val_alignment[idx])
            template_prop_alignment = {}
            if prop_sheet.max_row >= 5:
                for idx, cell in enumerate(prop_sheet[4], start=1):
                     if cell and cell.alignment:
                           template_prop_alignment[idx] = copy(cell.alignment)
            for i, test in enumerate(renumbered_tests, start=2):
                note = test.get("notes", "")
                repeat_count = extract_stub_repeat_count(note)
                rows_to_append = [
                                   [i, '0', '', f"{function_name}00{i}", '', '', ''],
                                   [i, '1', repeat_count, note, '', '', '']
                                 ]
                start_row = prop_sheet.max_row + 1
                for row_data in rows_to_append:
                     prop_sheet.append(row_data)
                for row in prop_sheet.iter_rows(min_row=start_row, max_row=start_row + 1):
                     for idx, cell in enumerate(row, start=1):
                          #if idx == 1:
                               #cell.alignment = Alignment(horizontal='left')
                          if idx in (1, 3):
                              cell.alignment = Alignment(horizontal='left')
                          elif idx in template_prop_alignment:
                             cell.alignment = copy(template_prop_alignment[idx])

            updated_excel_path = os.path.join(UPDATED_DIR, f"{function_name}.xlsx")
            wb.save(updated_excel_path)
            files_to_send.append({
                'type': 'xlsx',
                'path': updated_excel_path,
                'filename': os.path.basename(updated_excel_path)
            })

        # === CSV Writing ===
        if 'csv' in file_types:
            csv_path = os.path.join(BASE_DIR, f"{function_name}.csv")
            if os.path.exists(csv_path):
                with open(csv_path, 'r') as f:
                    reader = csv.reader(f, delimiter=';')
                    rows = list(reader)

                if len(rows) < 3:
                    return jsonify({'error': 'CSV must have at least 3 rows: headers, roles, and data'}), 400

                headers = rows[0]
                roles = rows[1]
                existing_ids_csv = {row[0] for row in rows[2:] if row}

                csv_rows = rows.copy()
                suffix = 2
                for test in renumbered_tests:
                    base_id = test.get("test_case_id", "").rsplit('.', 1)[0]
                    new_id = f"{base_id}.{suffix}"
                    while new_id in existing_ids_csv:
                        suffix += 1
                        new_id = f"{base_id}.{suffix}"
                    test["test_case_id"] = new_id
                    csv_rows.append(get_value_row(test, headers, roles))
                    existing_ids_csv.add(new_id)
                    suffix += 1

                updated_csv_path = os.path.join(UPDATED_DIR, f"{function_name}.csv")
                with open(updated_csv_path, 'w', newline='') as f:
                    writer = csv.writer(f, delimiter=';')
                    writer.writerows(csv_rows)


                files_to_send.append({'type': 'csv', 'path': updated_csv_path, 'filename': os.path.basename(updated_csv_path)})

        # === Return as download ===
        if not files_to_send:
            return jsonify({'error': 'No matching files found'}), 404

        if len(files_to_send) == 1:
            file_info = files_to_send[0]
            mimetype = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' if file_info['type'] == 'xlsx' else 'text/csv'
            return send_file(
                file_info['path'],
                mimetype=mimetype,
                download_name=file_info['filename'],
                as_attachment=True
            )

        zip_buffer = BytesIO()
        with zipfile.ZipFile(zip_buffer, 'w') as zipf:
            for f in files_to_send:
                zipf.write(f['path'], arcname=f['filename'])
        zip_buffer.seek(0)
        return send_file(zip_buffer, mimetype='application/zip',
                         download_name=f"{function_name}_files.zip",
                         as_attachment=True)

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({'error': f'Internal server error: {str(e)}'}), 500



if __name__ == '__main__':
    app.run(debug=True)








