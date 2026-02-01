import os
import requests 
from flask import (
    Flask, render_template, request, redirect, url_for, session, flash
)
from dotenv import load_dotenv

# Supabase Client Library
from supabase import create_client, Client
from gotrue.errors import AuthApiError

# Load environment variables from .env file
load_dotenv()

# Get keys from the .env file
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")
SECRET_KEY = os.getenv("SECRET_KEY")

# ----------------------------------------------------------------------
# SUPABASE CLIENT SETUP
# ----------------------------------------------------------------------
# Create Supabase Client connection
try:
    supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
except Exception as e:
    # If connection fails, print error and exit
    print(f"ERROR: Supabase Client could not be initialized. Check .env file. Details: {e}")
    exit(1)

# REST API Headers (Used for direct table queries)
HEADERS = {
    "apikey": SUPABASE_KEY,
    "Authorization": f"Bearer {SUPABASE_KEY}",
    "Content-Type": "application/json"
}
# ----------------------------------------------------------------------

# Flask Setup
app = Flask(__name__)
# Set the secret key for session management
app.secret_key = SECRET_KEY 

# ----------------------------------------------------------------------
# 1. INDEX ROUTE
# ----------------------------------------------------------------------
@app.route('/')
def index():
    if 'user_id' in session:
        if session.get('role') in ['Team_Lead', 'Discipline_Officer', 'Technical_Manager']:
            return redirect(url_for('admin_dashboard'))
        return redirect(url_for('dashboard'))
        
    return render_template('index.html')

# ----------------------------------------------------------------------
# 2. LOGIN ROUTE
# ----------------------------------------------------------------------
@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        username = request.form['username']
        password = request.form['password']
        
        try:
            # Fetch user from the 'users' table
            response = supabase.table('users').select('*').eq('username', username).single().execute()
            user = response.data
            
            # Check Password (Note: Use hashing in production!)
            if user['password'] == password: 
                
                # Check Active Status
                if not user['is_active']:
                    flash("Your account has been deactivated. Contact the Discipline Officer.", 'danger')
                    return redirect(url_for('login'))
                
                # Set Session Variables
                session['user_id'] = user['id']
                session['username'] = user['username']
                session['role'] = user['role'] 
                
                flash(f"Welcome back, {user['username']}!", 'success')
                
                # Redirect based on Role
                if user['role'] in ['Team_Lead', 'Discipline_Officer', 'Technical_Manager']:
                    return redirect(url_for('admin_dashboard'))
                
                return redirect(url_for('dashboard'))
            else:
                flash('Incorrect password. Please try again.', 'danger')
                
        except Exception as e:
            # Handles cases where username is not found or other database errors
            flash(f"Login failed: Username '{username}' not found or database error.", 'danger')

    return render_template('login.html')

# ----------------------------------------------------------------------
# 3. SIGNUP ROUTE
# ----------------------------------------------------------------------
@app.route('/signup', methods=['GET', 'POST'])
def signup():
    # Fetch list of Teams for the dropdown menu
    try:
        teams_response = supabase.table('teams').select('id, team_name, team_focus').execute()
        teams_list = teams_response.data
    except Exception:
        flash("Database error: Could not load teams list.", 'danger')
        teams_list = []
        
    if request.method == 'POST':
        username = request.form['username']
        password = request.form['password']
        team_id = request.form['team_id']
        
        try:
            new_user_payload = {
                'username': username,
                'password': password,
                'team_id': team_id,
                'role': 'Team_Member', # Default role for new signups
                'is_active': True
            }
            
            response = supabase.table('users').insert(new_user_payload).execute()
            
            if response.data:
                flash(f"Account for '{username}' created successfully! Please log in.", 'success')
                return redirect(url_for('login'))
            else:
                flash("Signup failed due to a Supabase error.", 'danger')
                
        except Exception as e:
            if "duplicate key value violates unique constraint" in str(e):
                 flash(f"Username '{username}' already exists. Choose another.", 'danger')
            else:
                 flash(f"Signup Error: Could not create user.", 'danger')
            
    return render_template('signup.html', teams=teams_list)


# ----------------------------------------------------------------------
# 4. LOGOUT ROUTE
# ----------------------------------------------------------------------
@app.route('/logout')
def logout():
    session.pop('user_id', None)
    session.pop('username', None)
    session.pop('role', None)
    flash("You have been logged out successfully.", 'info')
    return redirect(url_for('index'))

# ----------------------------------------------------------------------
# 5. REQUIRED ROLE DECORATOR (Security Helper)
# ----------------------------------------------------------------------
def role_required(allowed_roles):
    def wrapper(f):
        def decorated_function(*args, **kwargs):
            if 'user_id' not in session:
                flash("You must log in to access this page.", 'warning')
                return redirect(url_for('login'))
            
            if session.get('role') not in allowed_roles:
                flash("Access denied. You do not have the required permissions.", 'danger')
                return redirect(url_for('dashboard'))
            
            return f(*args, **kwargs)
        decorated_function.__name__ = f.__name__
        return decorated_function
    return wrapper


# ----------------------------------------------------------------------
# 6. USER DASHBOARD (Placeholder for next step)
# ----------------------------------------------------------------------
@app.route('/dashboard')
@role_required(['Team_Member'])
def dashboard():
    # Next step: Implement logic to fetch team info, marks, attendance, and service request form
    
    return render_template('dashboard.html', username=session['username'], role=session['role'])

# ----------------------------------------------------------------------
# 7. ADMIN DASHBOARD (Placeholder for next step)
# ----------------------------------------------------------------------
@app.route('/admin', methods=['GET', 'POST'])
@role_required(['Team_Lead', 'Discipline_Officer', 'Technical_Manager'])
def admin_dashboard():
    # Next step: Implement forms for Attendance, Announcements, etc.
    
    return render_template('admin_dashboard.html', username=session['username'], role=session['role'])


# ----------------------------------------------------------------------
# RUN APP
# ----------------------------------------------------------------------
if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0')