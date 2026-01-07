import os
from typing import Optional
from google.auth.transport import requests
from google.oauth2 import id_token
from sqlmodel import Session
from ..models.user import User
from ..services.user_service import create_user


def verify_google_token(token: str) -> Optional[dict]:
    """
    Verify Google OAuth ID token
    """
    try:
        # Specify the CLIENT_ID of the app that accesses the backend
        idinfo = id_token.verify_oauth2_token(token, requests.Request())

        # Or, if multiple clients are allowed:
        # idinfo = id_token.verify_oauth2_token(token, requests.Request(), CLIENT_ID)

        # Get the Google Account ID from the decoded token
        user_id = idinfo['sub']
        email = idinfo['email']
        name = idinfo.get('name', '')

        return {
            'user_id': user_id,
            'email': email,
            'name': name
        }
    except ValueError:
        # Invalid token
        return None


def get_or_create_google_user(session: Session, token_data: dict) -> User:
    """
    Get existing user by email or create a new one if doesn't exist
    """
    # Check if user already exists by email
    existing_user = session.query(User).filter(User.email == token_data['email']).first()

    if existing_user:
        # Update the user with Google ID if not already set
        if not existing_user.google_id:
            existing_user.google_id = token_data['user_id']
            session.add(existing_user)
            session.commit()
            session.refresh(existing_user)
        return existing_user
    else:
        # Create new user
        # For Google users, we'll use a random password since they won't be using it
        import secrets
        import string
        random_password = ''.join(secrets.choice(string.ascii_letters + string.digits) for _ in range(16))

        user = create_user(session, token_data['email'], random_password, google_id=token_data['user_id'])
        return user