# Authentication System - Role-Based Login

## Overview
The application now uses a simple password-based authentication system with preset role passwords. All Replit authentication has been removed.

## Default Role Passwords

| Role | Password |
|------|----------|
| Admin | `admin123` |
| Supervisor | `supervisor123` |
| Billing Officer | `billing123` |
| Field Manager | `field123` |
| Customer Service | `service123` |

## How to Login

1. Navigate to `http://localhost:3000`
2. Select your role from the dropdown
3. Enter the corresponding password
4. Click "Login"

## Session Management

- Sessions are stored in PostgreSQL using `connect-pg-simple`
- Session duration: 7 days
- Sessions are automatically created in the `sessions` table
- Logout destroys the session and redirects to login page

## Security Notes

⚠️ **Important**: These are default passwords for development. In production:
- Change all passwords
- Use password hashing (bcrypt, argon2, etc.)
- Store passwords securely in the database
- Implement password reset functionality
- Add rate limiting for login attempts
- Consider adding 2FA for sensitive roles

## API Endpoints

- `POST /api/login` - Login with role and password
- `POST /api/logout` - Logout and destroy session
- `GET /api/auth/user` - Get current authenticated user

## Environment Variables

Add to your `.env` file:
```
SESSION_SECRET=your-secret-key-here-change-in-production
```

## Files Changed

- `server/auth/simpleAuth.ts` - New authentication system
- `server/routes.ts` - Updated to use new auth routes
- `server/index.ts` - Setup session middleware
- `client/src/pages/Landing.tsx` - Login form
- `client/src/App.tsx` - Protected routes with auth check
- `client/src/hooks/use-auth.ts` - Updated logout function
- `vite.config.ts` - Fixed syntax error

