# SamSanvad - AI Document Chat Application

A modern React-based web application that allows users to upload documents and chat with AI about their content. Built with a beautiful, responsive UI and integrated with a Flask backend supporting both individual users and organizations.

## Features

### 🔐 Authentication
- **Individual User Registration**: Create new accounts with email and password
- **Individual User Login**: Secure authentication with email/password
- **Password Reset**: Change passwords with current password verification
- **Session Management**: Persistent login sessions with localStorage
- **Organization Admin Signup/Login**: Admin-level authentication for organizations
- **Organization User Management**: Create and manage users within organizations

### 📄 Document Management
- **Individual File Upload**: Support for multiple file formats (PDF, TXT, DOCX, C, CPP, H, JSON, CSV, PY, MD, HTML)
- **Organization File Upload**: Department heads can upload files for their organization
- **Document Indexing**: Automatic AI-powered document indexing for better search
- **Document List**: View all uploaded documents with upload timestamps
- **Document Deletion**: Remove documents and their associated data
- **File Selection**: Choose specific documents for chat sessions

### 💬 AI Chat Interface
- **Individual Document Chat**: Ask questions about specific uploaded documents
- **Organization Document Chat**: Ask questions about organization documents
- **Real-time Responses**: Get AI-powered answers based on document content
- **Chat History**: View all previous conversations
- **Message Timestamps**: Track when questions were asked and answered
- **Robot Processing Animation**: Beautiful animated robot while AI processes questions
- **Toggle History**: Show/hide chat history with click functionality

### 📚 History Management
- **Individual History**: View chat history organized by documents and dates
- **Organization History**: Separate Q&A history for organization users
- **Date-based Deletion**: Delete chat history for specific dates
- **Conversation Tracking**: See all Q&A pairs with timestamps
- **File-based Cards**: Each file displayed in separate purple cards
- **Expandable History**: Click to expand/collapse file history

### 🎨 Modern UI/UX
- **Responsive Design**: Works perfectly on desktop, tablet, and mobile
- **Glass Morphism**: Beautiful backdrop blur effects
- **Gradient Buttons**: Modern gradient-styled interactive elements
- **Smooth Animations**: Engaging hover effects and transitions
- **Background Integration**: Uses custom background images and GIF logo
- **Fixed Layout**: Header and chat input fixed, scrollable content area
- **Gap Lines**: Visual separation with colored gap lines
- **Clean Message Design**: User messages (white text) and AI messages (blue text)
- **Personalized Welcome**: Welcome message includes username

## Technology Stack

### Frontend
- **React 19.1.0**: Modern React with hooks
- **React Router DOM 6.28.0**: Client-side routing
- **Axios**: HTTP client for API calls
- **CSS3**: Custom styling with modern features

### Backend Integration
- **Flask API**: RESTful backend services
- **MySQL Database**: Data persistence
- **OpenAI Integration**: AI-powered document processing
- **File Upload**: Secure file handling
- **LlamaIndex**: Document indexing and retrieval

## Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Python 3.8+
- MySQL Database
- Running Flask backend server (chatbot1.py)

### Frontend Setup

1. **Navigate to the React app directory:**
   ```bash
   cd samsanvad
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm start
   ```

4. **Open your browser and visit:**
   ```
   http://localhost:3000
   ```

### Backend Setup

1. **Install Python dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Set up environment variables:**
   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   ```

3. **Configure MySQL database:**
   - Host: localhost
   - User: root
   - Password: root
   - Database: sambot

4. **Run the Flask server:**
   ```bash
   python chatbot1.py
   ```

## API Endpoints

### Individual User Endpoints
- `POST /signup` - User registration
- `POST /login` - User authentication
- `POST /reset_password` - Password reset
- `POST /upload` - File upload
- `POST /ask` - Ask questions about documents
- `POST /deletefile` - Delete documents
- `GET /documents/<uuid>` - List user documents
- `GET /document/<uuid>/<filename>` - Get document details
- `GET /qa_history/grouped/<uuid>` - Get chat history
- `POST /qa_history/clear_by_date` - Delete history by date

### Organization Endpoints
- `POST /admin/signup` - Admin registration
- `POST /admin/login` - Admin authentication
- `POST /admin/reset-password` - Admin password reset
- `POST /organizationuser/signup` - Organization user creation
- `POST /organizationuser/login` - Organization user login
- `POST /organizationuser/reset-password` - Organization user password reset
- `POST /organization/upload` - Organization file upload
- `POST /delete_orgofile` - Delete organization files
- `POST /documentlist` - List organization documents
- `POST /selectdocument` - Select organization document
- `POST /askorganization` - Ask questions about organization documents

## Project Structure

```
LatestSamsanvad/
├── chatbot1.py                 # Flask backend server
├── requirements.txt            # Python dependencies
├── samsanvad/                  # React frontend
│   ├── public/
│   │   ├── index.html
│   │   └── favicon.ico
│   ├── src/
│   │   ├── assets/
│   │   │   ├── background_1.png
│   │   │   ├── background_2.png
│   │   │   └── SAM-SANVAD2.gif
│   │   ├── components/
│   │   │   └── login.jsx
│   │   ├── pages/
│   │   │   ├── Chatbot.jsx     # Main chat interface
│   │   │   ├── Chatbot.css     # Chat styling
│   │   │   ├── Auth.css
│   │   │   └── Chat.css
│   │   ├── App.js
│   │   ├── App.css
│   │   └── index.js
│   ├── package.json
│   └── README.md
├── uploaded_files/             # File storage
└── venv/                       # Python virtual environment
```

## Key Features in Detail

### 🔐 Authentication System
- **Individual Users**: Personal accounts with document management
- **Organization Admins**: Can create and manage organization users
- **Organization Users**: Department-based access to organization documents
- **Role-based Access**: Department heads can upload files, regular users can chat

### 📄 Document Management
- **Individual Uploads**: Personal document storage and management
- **Organization Uploads**: Department heads upload files for their organization
- **File Organization**: Files organized by organization → application type → department
- **Automatic Indexing**: LlamaIndex creates searchable document indexes
- **File Selection**: Choose specific documents for chat sessions

### 💬 Enhanced Chat Interface
- **Robot Processing**: Animated robot with blinking eyes and processing dots
- **Message Styling**: User messages (white text on transparent background), AI messages (blue text on white background)
- **Toggle History**: Click to show/hide chat history
- **File Cards**: Each file displayed in separate purple gradient cards
- **Expandable Files**: Click file headers to expand/collapse history
- **Personalized Welcome**: "Welcome to SamSanvad, [Username]!"

### 🎨 UI/UX Improvements
- **Fixed Layout**: Header (80px) + gap (3vh) + scrollable content + fixed chat input
- **Gap Lines**: Vertical blue line between sidebar and chat area
- **Clean Design**: No shadows, single message boxes
- **Responsive**: Works on all screen sizes
- **Smooth Animations**: Hover effects and transitions

## Database Schema

### Individual Users
```sql
users (id, uuid, name, email, password)
file_uploads (id, email, uuid, filename, upload_time)
file_qa_history (id, uuid, filename, question, answer, timestamp)
```

### Organization Users
```sql
admin (id, name, email, password, organization_name, is_admin)
organizationuser (id, name, email, password, organizationname, department, is_dphead, is_user, created_by_admin)
organization_file_uploads (id, organization_name, type_application, department, filename, email)
file_qa_history_organization (id, email, organization_name, type_application, department, filename, question, answer, timestamp)
```

## API Usage Examples

### Individual User Chat
```bash
curl -X POST http://localhost:5000/ask \
  -H "Content-Type: application/json" \
  -d '{
    "uuid": "user-uuid",
    "filename": "document.pdf",
    "question": "What is this document about?"
  }'
```

### Organization User Chat
```bash
curl -X POST http://localhost:5000/askorganization \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@company.com",
    "question": "What is the main topic?",
    "organization_name": "CompanyName",
    "type_application": "chatbot",
    "department": "Engineering",
    "filename": "manual.pdf"
  }'
```

## Development

### Available Scripts

```bash
# Start React development server
cd samsanvad
npm start

# Start Flask backend server
python chatbot1.py

# Install Python dependencies
pip install -r requirements.txt
```

### Environment Variables

Create a `.env` file in the root directory:

```env
OPENAI_API_KEY=your_openai_api_key_here
```

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support and questions, please contact the development team or create an issue in the repository.
