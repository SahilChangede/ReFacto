# SAM-SANVAD Admin Panel

## Overview
The SAM-SANVAD Admin Panel is a comprehensive administrative interface that allows system administrators to manage users, organizations, and system settings. It provides secure access control and user management capabilities for the SAM-SANVAD platform.

## Features

### 🔐 Authentication
- **Admin Login**: Secure login with email and password
- **Admin Signup**: New admin account creation
- **Password Reset**: Self-service password recovery
- **Session Management**: Secure token-based authentication

### 📊 Dashboard Overview
- **Statistics Cards**: Total users, organizations, active users, and files
- **Recent Activity**: System activity monitoring
- **Quick Actions**: Access to key administrative functions

### 👥 User Management
- **User List**: View all registered users
- **User Creation**: Add new users with role assignment
- **Role Management**: Department Head and Regular User roles
- **User Search**: Filter users by name, email, or organization
- **Bulk Operations**: Manage multiple users simultaneously

### 🏢 Organization Management
- **Organization List**: View all registered organizations
- **Organization Creation**: Add new organizations with admin accounts
- **Admin Assignment**: Designate organization administrators
- **Organization Search**: Filter organizations by name or admin email

### ⚙️ System Settings
- **Configuration Panel**: System-wide settings management
- **Access Control**: Permission and role management
- **System Monitoring**: Performance and usage statistics

## Technical Architecture

### Frontend Components
- **AdminLogin.jsx**: Admin authentication interface
- **AdminSignup.jsx**: New admin registration
- **AdminDashboard.jsx**: Main administrative dashboard
- **Landing.jsx**: Entry point with user type selection

### Backend API Endpoints
```
POST /admin/signup          - Create new admin account
POST /admin/login           - Admin authentication
POST /admin/reset-password  - Password recovery
GET  /admin/users           - Retrieve all users
GET  /admin/organizations   - Retrieve all organizations
```

### Database Schema
```sql
-- Admin table
CREATE TABLE admin (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255),
    email VARCHAR(255) UNIQUE,
    password VARCHAR(255),
    organization_name VARCHAR(255),
    is_admin TINYINT DEFAULT 1
);

-- Organization users table
CREATE TABLE organizationuser (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255),
    email VARCHAR(255) UNIQUE,
    password VARCHAR(255),
    organizationname VARCHAR(255),
    department VARCHAR(255),
    is_dphead TINYINT DEFAULT 0,
    is_user TINYINT DEFAULT 1,
    created_by_admin VARCHAR(36)
);
```

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- MySQL database
- Python 3.7+ (for backend)
- Flask and required Python packages

### Frontend Setup
1. Navigate to the project directory
2. Install dependencies: `npm install`
3. Start development server: `npm start`

### Backend Setup
1. Ensure MySQL is running
2. Install Python dependencies: `pip install -r requirements.txt`
3. Start Flask server: `python chatbot1.py`

### Database Configuration
Update database connection settings in `chatbot1.py`:
```python
db = mysql.connector.connect(
    host="localhost",
    user="root",
    password="root",
    database="sambot"
)
```

## Usage Guide

### Admin Login
1. Navigate to `/admin-login`
2. Enter admin credentials
3. Access dashboard upon successful authentication

### Creating New Admin Account
1. Navigate to `/admin-signup`
2. Fill in required information
3. Submit form to create account
4. Use new credentials to login

### Managing Users
1. Navigate to "Users" tab in dashboard
2. Use search and filters to find specific users
3. Click "Add User" to create new users
4. Assign appropriate roles and departments

### Managing Organizations
1. Navigate to "Organizations" tab
2. View existing organizations
3. Click "Add Organization" to create new ones
4. Assign organization administrators

## Security Features

### Authentication
- Password hashing using SHA-256
- Secure session management
- Protected route access

### Authorization
- Role-based access control
- Admin-only functionality
- Secure API endpoints

### Data Protection
- Input validation and sanitization
- SQL injection prevention
- XSS protection

## API Documentation

### Admin Signup
```http
POST /admin/signup
Content-Type: application/json

{
    "name": "Admin Name",
    "email": "admin@example.com",
    "password": "securepassword",
    "organization_name": "Organization Name"
}
```

### Admin Login
```http
POST /admin/login
Content-Type: application/json

{
    "email": "admin@example.com",
    "password": "securepassword"
}
```

### Get Users
```http
GET /admin/users
Authorization: Bearer <admin_token>
```

### Get Organizations
```http
GET /admin/organizations
Authorization: Bearer <admin_token>
```

## File Structure
```
src/
├── pages/
│   ├── AdminLogin.jsx          # Admin login component
│   ├── AdminLogin.css          # Admin login styles
│   ├── AdminSignup.jsx         # Admin signup component
│   ├── AdminSignup.css         # Admin signup styles
│   ├── AdminDashboard.jsx      # Main admin dashboard
│   ├── AdminDashboard.css      # Dashboard styles
│   ├── Landing.jsx             # Landing page
│   └── Landing.css             # Landing page styles
├── App.js                      # Main routing configuration
└── App.css                     # Global styles
```

## Customization

### Styling
- CSS files use CSS custom properties for easy theming
- Responsive design with mobile-first approach
- Consistent design language across components

### Adding New Features
1. Create new component in `src/pages/`
2. Add corresponding CSS file
3. Update routing in `App.js`
4. Implement backend API endpoints if needed

### Modifying Existing Features
- Update component logic in respective JSX files
- Modify styles in corresponding CSS files
- Update API calls and data handling as needed

## Troubleshooting

### Common Issues
1. **Login Failures**: Check database connection and user credentials
2. **API Errors**: Verify backend server is running
3. **Styling Issues**: Check CSS file paths and imports
4. **Routing Problems**: Ensure all routes are properly configured

### Debug Mode
Enable console logging for debugging:
```javascript
console.log('Debug information:', data);
```

### Error Handling
- Frontend displays user-friendly error messages
- Backend returns structured error responses
- Logging for debugging and monitoring

## Contributing

### Development Guidelines
1. Follow existing code structure and naming conventions
2. Maintain consistent styling and UI patterns
3. Add proper error handling and validation
4. Test thoroughly before submitting changes

### Code Review
- Ensure all components are properly documented
- Verify responsive design across devices
- Check accessibility and usability
- Validate security measures

## Support

For technical support or questions about the admin panel:
1. Check this documentation first
2. Review error logs and console output
3. Verify database connectivity and configuration
4. Contact the development team for assistance

## Version History

### v1.0.0
- Initial admin panel implementation
- User and organization management
- Basic dashboard functionality
- Authentication and authorization

### Future Enhancements
- Advanced analytics and reporting
- Bulk import/export functionality
- Enhanced security features
- Mobile app integration
- API rate limiting and monitoring
