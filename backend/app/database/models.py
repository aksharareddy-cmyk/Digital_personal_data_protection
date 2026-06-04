from sqlalchemy import Column, Integer, Text, DateTime
from datetime import datetime
from sqlalchemy import String

from app.database.db import Base

class ScanHistory(Base):

    __tablename__ = "scan_history"

    id = Column(Integer, primary_key=True, index=True)

    original_text = Column(Text)

    masked_text = Column(Text)

    classification = Column(String, default="")

    created_at = Column(DateTime, default=datetime.utcnow)
class Consent(Base):
    __tablename__ = "consents"

    id = Column(Integer, primary_key=True)
    user_name = Column(String)
    purpose = Column(String)
    status = Column(String)

    expiry_date = Column(String)

    created_at = Column(DateTime, default=datetime.utcnow)
class UserRequest(Base):

    __tablename__ = "user_requests"

    id = Column(Integer, primary_key=True, index=True)

    user_name = Column(String)

    request_type = Column(String)

    status = Column(String)

    created_at = Column(DateTime, default=datetime.utcnow)
class Breach(Base):

    __tablename__ = "breaches"

    id = Column(Integer, primary_key=True, index=True)

    title = Column(String)

    description = Column(Text)

    severity = Column(String)

    status = Column(String)

    created_at = Column(DateTime, default=datetime.utcnow)

class AuditLog(Base):

    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)

    action = Column(String)

    details = Column(Text)

    created_at = Column(DateTime, default=datetime.utcnow)
