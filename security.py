"""
Security utilities for ChurnShield AI.
Implements environment variable handling and agent-scoped permissions.
"""

import os
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables on module import
load_dotenv()


def get_api_key(key_name: str) -> str:
    """
    Securely load API keys from environment variables.
    Never hardcode credentials.
    """
    value = os.getenv(key_name)
    if not value:
        raise ValueError(
            f"{key_name} not found in environment variables. "
            f"Please check your .env file."
        )
    return value


def validate_data_path(path: str) -> Path:
    """
    Validate that a data path is within the allowed data directory.
    Prevents directory traversal attacks and ensures data isolation.

    Agent-scoped permission: agents can ONLY access files in ./data/
    """
    allowed_base = Path("./data").resolve()
    target = Path(path).resolve()

    # Security check 1: Prevent directory traversal (../etc/passwd)
    try:
        target.relative_to(allowed_base)
    except ValueError:
        raise ValueError(
            f"SECURITY VIOLATION: Path {path} is outside the allowed "
            f"data directory ({allowed_base}). Access denied."
        )

    # Security check 2: Ensure file exists
    if not target.exists():
        raise FileNotFoundError(
            f"Dataset not found: {path}. Please download the Telco "
            f"Customer Churn dataset from Kaggle and place it in ./data/"
        )

    # Security check 3: Ensure it's a file, not a directory
    if not target.is_file():
        raise ValueError(f"Path {path} is not a valid file.")

    return target


def sanitize_agent_output(output: str) -> str:
    """
    Basic output sanitization to prevent accidental data leakage.
    Removes potential PII patterns (simple heuristic).
    """
    import re
    # Simple regex to detect potential phone numbers (US format)
    output = re.sub(r'\d{3}-\d{3}-\d{4}', '[PHONE_REDACTED]', output)
    # Detect potential SSN patterns
    output = re.sub(r'\d{3}-\d{2}-\d{4}', '[SSN_REDACTED]', output)
    return output
