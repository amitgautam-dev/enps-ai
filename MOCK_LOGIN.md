# Mock Login Credentials

The application uses mock data by default. Use the following credentials to test different user roles:

## Available Mock Users

### Admin User
- **Email**: `admin@company.com`
- **Password**: `admin123`
- **Role**: Admin
- **Department**: Executive

### HR Manager
- **Email**: `hr@company.com`
- **Password**: `hr123`
- **Role**: HR
- **Department**: Human Resources

### Team Manager
- **Email**: `manager@company.com`
- **Password**: `manager123`
- **Role**: Manager
- **Department**: Engineering

### Employee
- **Email**: `employee@company.com`
- **Password**: `employee123`
- **Role**: Employee
- **Department**: Engineering

## Disabling Mock Data

To use a real backend API instead of mock data, create a `.env` file and set:

```
VITE_USE_MOCK_DATA=false
VITE_API_BASE_URL=http://localhost:3001/api
```

By default, mock data is enabled if `VITE_USE_MOCK_DATA` is not set.

