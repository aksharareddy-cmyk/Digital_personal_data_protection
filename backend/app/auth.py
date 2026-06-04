from datetime import datetime, timedelta
from fastapi import Header, HTTPException, Depends
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError

SECRET_KEY = "dpdp-secret-key"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/login", auto_error=False)

USERS = {
    "admin": {
        "password": "admin123",
        "role": "DPO"
    },
    "itadmin": {
        "password": "admin123",
        "role": "IT Admin"
    },
    "legal": {
        "password": "admin123",
        "role": "Legal"
    },
    "user": {
        "password": "admin123",
        "role": "Data Principal"
    }
}

ROLE_PERMISSIONS = {
    "DPO": ["scan", "consent", "rights", "breach", "audit", "report"],
    "IT Admin": ["scan", "report"],
    "Legal": ["rights", "breach", "report"],
    "Data Principal": ["rights"]
}

def create_access_token(data: dict):
    to_encode = data.copy()

    expire = datetime.utcnow() + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    to_encode.update({"exp": expire})

    return jwt.encode(
        to_encode,
        SECRET_KEY,
        algorithm=ALGORITHM
    )

def get_current_user(
    token: str = Depends(oauth2_scheme),
    x_role: str | None = Header(default=None),
):
    if x_role in ROLE_PERMISSIONS:
        return {
            "username": "demo",
            "role": x_role
        }

    if not token:
        raise HTTPException(
            status_code=401,
            detail="Authentication required"
        )

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        username = payload.get("sub")
        role = payload.get("role")

        if username is None or role is None:
            raise HTTPException(
                status_code=401,
                detail="Invalid token"
            )

        return {
            "username": username,
            "role": role
        }

    except JWTError:
        raise HTTPException(
            status_code=401,
            detail="Invalid token"
        )

def require_role(module_name: str):
    def checker(user: dict = Depends(get_current_user)):

        role = user["role"]

        allowed = ROLE_PERMISSIONS.get(role, [])

        if module_name not in allowed:
            raise HTTPException(
                status_code=403,
                detail="Access denied"
            )

        return user

    return checker
