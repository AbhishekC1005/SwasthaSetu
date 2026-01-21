"""
Password validation utilities.
"""
import re
from typing import Optional


class PasswordValidator:
    """Validate password strength and security requirements."""
    
    # Password requirements
    MIN_LENGTH = 8
    MAX_LENGTH = 128
    
    # Regex patterns
    UPPERCASE_PATTERN = re.compile(r'[A-Z]')
    LOWERCASE_PATTERN = re.compile(r'[a-z]')
    DIGIT_PATTERN = re.compile(r'\d')
    SPECIAL_CHAR_PATTERN = re.compile(r'[!@#$%^&*(),.?":{}|<>]')
    
    @classmethod
    def validate(cls, password: str) -> tuple[bool, Optional[str]]:
        """
        Validate password against security requirements.
        
        Returns:
            tuple: (is_valid, error_message)
        """
        # Check length
        if len(password) < cls.MIN_LENGTH:
            return False, f"Password must be at least {cls.MIN_LENGTH} characters long"
        
        if len(password) > cls.MAX_LENGTH:
            return False, f"Password must not exceed {cls.MAX_LENGTH} characters"
        
        # Check for uppercase letter
        if not cls.UPPERCASE_PATTERN.search(password):
            return False, "Password must contain at least one uppercase letter"
        
        # Check for lowercase letter
        if not cls.LOWERCASE_PATTERN.search(password):
            return False, "Password must contain at least one lowercase letter"
        
        # Check for digit
        if not cls.DIGIT_PATTERN.search(password):
            return False, "Password must contain at least one number"
        
        # All checks passed
        return True, None
    
    @classmethod
    def get_strength(cls, password: str) -> dict:
        """
        Calculate password strength score and feedback.
        
        Returns:
            dict: {
                "score": 0-4 (weak to strong),
                "feedback": list of suggestions
            }
        """
        score = 0
        feedback = []
        
        # Length scoring
        if len(password) >= cls.MIN_LENGTH:
            score += 1
        else:
            feedback.append(f"Use at least {cls.MIN_LENGTH} characters")
        
        if len(password) >= 12:
            score += 1
        
        # Character variety
        has_upper = bool(cls.UPPERCASE_PATTERN.search(password))
        has_lower = bool(cls.LOWERCASE_PATTERN.search(password))
        has_digit = bool(cls.DIGIT_PATTERN.search(password))
        has_special = bool(cls.SPECIAL_CHAR_PATTERN.search(password))
        
        if has_upper and has_lower:
            score += 1
        else:
            feedback.append("Mix uppercase and lowercase letters")
        
        if has_digit:
            score += 1
        else:
            feedback.append("Add numbers")
        
        if has_special:
            score += 1
            feedback.append("Great! You're using special characters")
        else:
            feedback.append("Consider adding special characters (!@#$%^&*)")
        
        # Cap score at 4
        score = min(score, 4)
        
        return {
            "score": score,
            "strength": ["Very Weak", "Weak", "Fair", "Good", "Strong"][score],
            "feedback": feedback
        }


def validate_password(password: str) -> None:
    """
    Validate password and raise exception if invalid.
    
    Raises:
        ValueError: If password doesn't meet requirements
    """
    is_valid, error_message = PasswordValidator.validate(password)
    if not is_valid:
        raise ValueError(error_message)
