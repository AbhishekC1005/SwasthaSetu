"""
Input sanitization utilities to prevent injection attacks.
"""
import html
import re
from typing import Any, Dict, List, Union


class InputSanitizer:
    """Sanitize user inputs to prevent injection attacks."""
    
    # Dangerous MongoDB operators that could be used for injection
    DANGEROUS_MONGO_OPERATORS = [
        "$where", "$regex", "$ne", "$gt", "$gte", "$lt", "$lte",
        "$in", "$nin", "$exists", "$type", "$expr", "$jsonSchema"
    ]
    
    # SQL-like keywords (just in case)
    SQL_KEYWORDS = [
        "SELECT", "INSERT", "UPDATE", "DELETE", "DROP", "CREATE",
        "ALTER", "EXEC", "UNION", "SCRIPT", "JAVASCRIPT"
    ]
    
    @staticmethod
    def sanitize_string(text: str, max_length: int = 10000) -> str:
        """
        Sanitize string input by escaping HTML and limiting length.
        
        Args:
            text: Input text to sanitize
            max_length: Maximum allowed length
            
        Returns:
            Sanitized text
        """
        if not isinstance(text, str):
            return str(text)
        
        # Limit length
        text = text[:max_length]
        
        # Escape HTML to prevent XSS
        text = html.escape(text)
        
        # Remove null bytes
        text = text.replace('\x00', '')
        
        return text.strip()
    
    @staticmethod
    def sanitize_email(email: str) -> str:
        """
        Sanitize email address.
        
        Args:
            email: Email to sanitize
            
        Returns:
            Sanitized email
            
        Raises:
            ValueError: If email format is invalid
        """
        email = email.lower().strip()
        
        # Basic email validation
        email_pattern = re.compile(r'^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$')
        if not email_pattern.match(email):
            raise ValueError("Invalid email format")
        
        return email
    
    @classmethod
    def sanitize_mongo_query(cls, query: Dict[str, Any]) -> Dict[str, Any]:
        """
        Sanitize MongoDB query to prevent injection attacks.
        
        Args:
            query: MongoDB query dict
            
        Returns:
            Sanitized query
            
        Raises:
            ValueError: If dangerous operators detected
        """
        def check_dict(d: dict) -> dict:
            sanitized = {}
            for key, value in d.items():
                # Check for dangerous operators
                if isinstance(key, str) and key.startswith('$'):
                    if key in cls.DANGEROUS_MONGO_OPERATORS:
                        raise ValueError(f"Dangerous MongoDB operator detected: {key}")
                
                # Recursively check nested dicts
                if isinstance(value, dict):
                    sanitized[key] = check_dict(value)
                elif isinstance(value, list):
                    sanitized[key] = [check_dict(item) if isinstance(item, dict) else item for item in value]
                else:
                    sanitized[key] = value
            
            return sanitized
        
        return check_dict(query)
    
    @classmethod
    def sanitize_search_query(cls, query: str) -> str:
        """
        Sanitize search query to prevent injection.
        
        Args:
            query: Search query string
            
        Returns:
            Sanitized query
        """
        # Remove dangerous characters
        query = re.sub(r'[{}$]', '', query)
        
        # Check for SQL keywords (just in case)
        upper_query = query.upper()
        for keyword in cls.SQL_KEYWORDS:
            if keyword in upper_query:
                # Don't reject, just log warning
                from app.core.logger import logger
                logger.warning(f"Suspicious keyword in search query: {keyword}")
        
        # Escape regex special characters for safe regex usage
        query = re.escape(query)
        
        return query
    
    @classmethod
    def sanitize_user_input(cls, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Sanitize all string fields in user input data.
        
        Args:
            data: User input dictionary
            
        Returns:
            Sanitized data
        """
        sanitized = {}
        
        for key, value in data.items():
            if isinstance(value, str):
                # Special handling for email
                if 'email' in key.lower():
                    try:
                        sanitized[key] = cls.sanitize_email(value)
                    except ValueError:
                        sanitized[key] = value.lower().strip()
                else:
                    sanitized[key] = cls.sanitize_string(value)
            elif isinstance(value, dict):
                sanitized[key] = cls.sanitize_user_input(value)
            elif isinstance(value, list):
                sanitized[key] = [
                    cls.sanitize_user_input(item) if isinstance(item, dict) 
                    else cls.sanitize_string(str(item)) if isinstance(item, str)
                    else item
                    for item in value
                ]
            else:
                sanitized[key] = value
        
        return sanitized
    
    @staticmethod
    def validate_object_id(id_string: str) -> bool:
        """
        Validate MongoDB ObjectId format.
        
        Args:
            id_string: String to validate
            
        Returns:
            True if valid ObjectId format
        """
        if not isinstance(id_string, str):
            return False
        
        # ObjectId is 24 hex characters
        return bool(re.match(r'^[a-f0-9]{24}$', id_string))


# Convenience function
def sanitize(data: Union[str, Dict[str, Any]]) -> Union[str, Dict[str, Any]]:
    """
    Convenience function to sanitize input.
    
    Args:
        data: String or dict to sanitize
        
    Returns:
        Sanitized data
    """
    if isinstance(data, str):
        return InputSanitizer.sanitize_string(data)
    elif isinstance(data, dict):
        return InputSanitizer.sanitize_user_input(data)
    else:
        return data
