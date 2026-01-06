# AI Integration for Tradepost - Phase 2
# Using Emergent LLM Key for verification and moderation

import os
import base64
import json
from typing import Optional, Dict, List
import re


def get_emergent_llm_key():
    """Get Emergent LLM key from environment"""
    # This will be set via emergent_integrations_manager tool
    return os.getenv("EMERGENT_LLM_KEY", "")


async def verify_id_document_ai(
    id_number: str,
    document_text: str,
    selfie_data: Optional[str] = None
) -> Dict:
    """
    AI-powered ID document verification
    
    Args:
        id_number: South African ID number
        document_text: Extracted text from ID document (OCR)
        selfie_data: Base64 encoded selfie image (optional)
    
    Returns:
        Dict with verification results
    """
    results = {
        "verified": False,
        "confidence": 0.0,
        "age_verified": False,
        "age": None,
        "flags": [],
        "extracted_data": {}
    }
    
    # Validate SA ID number format (13 digits)
    if not re.match(r'^\d{13}$', id_number):
        results["flags"].append("Invalid ID number format")
        return results
    
    # Extract birth date from ID number
    # Format: YYMMDD GSSS CAZ
    try:
        year = int(id_number[0:2])
        month = int(id_number[2:4])
        day = int(id_number[4:6])
        
        # Determine century
        current_year = 2025
        if year <= 25:  # Born after 2000
            birth_year = 2000 + year
        else:  # Born before 2000
            birth_year = 1900 + year
        
        # Calculate age
        from datetime import datetime
        birth_date = datetime(birth_year, month, day)
        age = (datetime.now() - birth_date).days // 365
        
        results["age"] = age
        results["extracted_data"]["birth_date"] = birth_date.isoformat()
        results["extracted_data"]["age"] = age
        
        # Age verification (18+)
        if age >= 18:
            results["age_verified"] = True
        else:
            results["flags"].append(f"Under 18 years old (age: {age})")
        
    except Exception as e:
        results["flags"].append(f"Error extracting date from ID: {str(e)}")
        return results
    
    # Basic validation passed
    results["confidence"] = 0.7  # Base confidence
    
    # Check document text matches ID number
    if id_number in document_text:
        results["confidence"] += 0.15
    else:
        results["flags"].append("ID number not found in document text")
    
    # TODO: Call Emergent LLM for advanced verification
    # This would use vision model to:
    # - Verify document authenticity
    # - Match selfie to ID photo
    # - Check for tampering
    # For now, we'll use rule-based checks
    
    # Document quality check
    if len(document_text) > 50:  # Has substantial text
        results["confidence"] += 0.1
    else:
        results["flags"].append("Document text too short")
    
    # Selfie matching (if provided)
    if selfie_data:
        results["confidence"] += 0.05
        results["extracted_data"]["selfie_provided"] = True
    
    # Final verification decision
    if results["confidence"] >= 0.75 and len(results["flags"]) == 0:
        results["verified"] = True
    
    return results


async def verify_business_document_ai(
    cipc_number: str,
    company_name: str,
    document_text: str
) -> Dict:
    """
    AI-powered business document verification
    
    Args:
        cipc_number: CIPC registration number
        company_name: Business name
        document_text: Extracted text from CIPC document
    
    Returns:
        Dict with verification results
    """
    results = {
        "verified": False,
        "confidence": 0.0,
        "flags": [],
        "extracted_data": {}
    }
    
    # Validate CIPC number format (various formats possible)
    if not cipc_number or len(cipc_number) < 10:
        results["flags"].append("Invalid CIPC number format")
        return results
    
    results["extracted_data"]["cipc_number"] = cipc_number
    results["extracted_data"]["company_name"] = company_name
    
    # Base confidence
    results["confidence"] = 0.5
    
    # Check if CIPC number in document
    if cipc_number in document_text:
        results["confidence"] += 0.2
    else:
        results["flags"].append("CIPC number not found in document")
    
    # Check if company name in document
    if company_name.lower() in document_text.lower():
        results["confidence"] += 0.2
    else:
        results["flags"].append("Company name not found in document")
    
    # Document quality
    if len(document_text) > 100:
        results["confidence"] += 0.1
    else:
        results["flags"].append("Document text too short")
    
    # TODO: Call Emergent LLM for advanced verification
    # This would:
    # - Verify document format matches CIPC standard
    # - Extract registration date
    # - Verify business status (active/inactive)
    
    # Final decision
    if results["confidence"] >= 0.7:
        results["verified"] = True
    else:
        # Send to moderator for manual review
        results["requires_manual_review"] = True
    
    return results


async def moderate_message_content_ai(message_text: str) -> Dict:
    """
    AI-powered message content moderation
    
    Args:
        message_text: Message content to moderate
    
    Returns:
        Dict with moderation results
    """
    results = {
        "approved": True,
        "confidence": 1.0,
        "flags": [],
        "severity": "none"  # none, low, medium, high, critical
    }
    
    # Rule-based checks (fast, no API calls)
    message_lower = message_text.lower()
    
    # Profanity check (basic list)
    profanity_words = [
        "fuck", "shit", "bitch", "asshole", "damn", "crap",
        "bastard", "dick", "pussy", "cock", "nigger", "fag"
    ]
    
    found_profanity = []
    for word in profanity_words:
        if word in message_lower:
            found_profanity.append(word)
    
    if found_profanity:
        results["flags"].append(f"Profanity detected: {', '.join(found_profanity)}")
        results["severity"] = "high"
        results["approved"] = False
        results["confidence"] = 0.9
    
    # Spam detection (excessive caps, repeated characters)
    caps_ratio = sum(1 for c in message_text if c.isupper()) / max(len(message_text), 1)
    if caps_ratio > 0.7 and len(message_text) > 20:
        results["flags"].append("Excessive capital letters")
        results["severity"] = "medium"
        results["confidence"] = 0.7
    
    # Repeated characters (e.g., "hellooooooo")
    if re.search(r'(.)\1{4,}', message_text):
        results["flags"].append("Excessive character repetition")
        results["severity"] = "low"
    
    # Phone number sharing (might be ToS violation)
    if re.search(r'\b\d{10,}\b', message_text):
        results["flags"].append("Phone number detected")
        results["severity"] = "low"
        # Don't block, just flag
    
    # TODO: Call Emergent LLM for advanced moderation
    # This would detect:
    # - Hate speech
    # - Sexual content
    # - Threats/violence
    # - Scam attempts
    # - Context-based toxicity
    
    return results


async def moderate_listing_content_ai(
    title: str,
    description: str,
    category: str
) -> Dict:
    """
    AI-powered listing content moderation
    
    Args:
        title: Listing title
        description: Listing description
        category: Listing category
    
    Returns:
        Dict with moderation results
    """
    results = {
        "approved": True,
        "confidence": 1.0,
        "flags": [],
        "severity": "none"
    }
    
    combined_text = f"{title} {description}".lower()
    
    # Check for prohibited items
    prohibited_keywords = [
        "weapon", "gun", "firearm", "explosive", "ammunition",
        "drug", "marijuana", "cocaine", "heroin", "meth",
        "counterfeit", "fake id", "stolen", "illegal"
    ]
    
    found_prohibited = []
    for keyword in prohibited_keywords:
        if keyword in combined_text:
            found_prohibited.append(keyword)
    
    if found_prohibited:
        results["flags"].append(f"Prohibited items: {', '.join(found_prohibited)}")
        results["severity"] = "critical"
        results["approved"] = False
        results["confidence"] = 0.95
    
    # Check for price manipulation keywords
    scam_keywords = ["guaranteed profit", "make money fast", "get rich quick", "no risk"]
    found_scam = []
    for keyword in scam_keywords:
        if keyword in combined_text:
            found_scam.append(keyword)
    
    if found_scam:
        results["flags"].append(f"Potential scam indicators: {', '.join(found_scam)}")
        results["severity"] = "high"
        results["confidence"] = 0.8
    
    # Category mismatch detection
    # TODO: Use AI to detect if listing content matches category
    
    # Quality checks
    if len(title) < 5:
        results["flags"].append("Title too short")
        results["severity"] = "low"
    
    if len(description) < 20:
        results["flags"].append("Description too short")
        results["severity"] = "low"
    
    return results


async def generate_ai_search_suggestions(query: str, context: Dict) -> List[str]:
    """
    Generate smart search suggestions using AI
    
    Args:
        query: User's search query
        context: Additional context (location, previous searches, etc.)
    
    Returns:
        List of search suggestions
    """
    suggestions = []
    
    # Rule-based suggestions for now
    query_lower = query.lower()
    
    # Category-based suggestions
    category_keywords = {
        "car": ["cars", "vehicles", "automotive", "transport"],
        "phone": ["smartphones", "mobile phones", "iphone", "samsung"],
        "job": ["employment", "work", "career", "position"],
        "house": ["property", "real estate", "home", "accommodation"]
    }
    
    for keyword, related in category_keywords.items():
        if keyword in query_lower:
            suggestions.extend([f"{query} in {context.get('location', 'South Africa')}" for _ in range(1)])
            suggestions.extend([f"{rel}" for rel in related[:2]])
            break
    
    # Location-based suggestions
    if context.get("location"):
        suggestions.append(f"{query} near {context['location']}")
    
    # TODO: Use Emergent LLM for intelligent suggestions
    # This would:
    # - Understand search intent
    # - Suggest related categories
    # - Correct spelling mistakes
    # - Recommend better search terms
    
    return suggestions[:5]  # Return top 5


# Export functions
__all__ = [
    'verify_id_document_ai',
    'verify_business_document_ai',
    'moderate_message_content_ai',
    'moderate_listing_content_ai',
    'generate_ai_search_suggestions'
]
