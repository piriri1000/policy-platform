from flask_sqlalchemy import SQLAlchemy
from flask_bcrypt import Bcrypt
from flask_cors import CORS
from cachetools import TTLCache
from config import Config

db = SQLAlchemy()
bcrypt = Bcrypt()
cors = CORS()

# 인메모리 캐시 (법안 API 응답 저장)
bill_list_cache = TTLCache(maxsize=Config.CACHE_MAX_SIZE, ttl=Config.CACHE_TTL_BILLS)
bill_detail_cache = TTLCache(maxsize=Config.CACHE_MAX_SIZE, ttl=Config.CACHE_TTL_BILL_DETAIL)
