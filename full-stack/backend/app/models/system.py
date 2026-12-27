import uuid
from datetime import datetime
from app import db

class MasterDataItem(db.Model):
    __tablename__ = 'master_data'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    section = db.Column(db.String(50), nullable=False, index=True)
    value = db.Column(db.String(150), nullable=False)
    label = db.Column(db.String(150), nullable=True)
    category = db.Column(db.String(50), nullable=True)
    sort_order = db.Column(db.Integer, default=0)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'section': self.section,
            'value': self.value,
            'label': self.label or self.value,
            'category': self.category,
            'sortOrder': self.sort_order,
            'isActive': self.is_active
        }

class AppSetting(db.Model):
    __tablename__ = 'app_settings'

    key = db.Column(db.String(100), primary_key=True)
    value = db.Column(db.Text, nullable=False)
    description = db.Column(db.String(255), nullable=True)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'key': self.key,
            'value': self.value,
            'description': self.description,
            'updatedAt': self.updated_at.isoformat() if self.updated_at else None
        }

class MasterPlatform(db.Model):
    __tablename__ = 'master_platforms'

    id = db.Column(db.String(32), primary_key=True)
    name = db.Column(db.String(64), nullable=False, unique=True)
    category = db.Column(db.String(32), nullable=False)
    icon = db.Column(db.String(64), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'category': self.category,
            'icon': self.icon
        }

class MasterStore(db.Model):
    __tablename__ = 'master_stores'

    id = db.Column(db.String(32), primary_key=True)
    name = db.Column(db.String(64), nullable=False, unique=True)
    website = db.Column(db.String(255), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'website': self.website
        }

class MasterPaymentMethod(db.Model):
    __tablename__ = 'master_payment_methods'

    id = db.Column(db.String(32), primary_key=True)
    name = db.Column(db.String(64), nullable=False, unique=True)
    type = db.Column(db.String(32), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'type': self.type
        }

class MasterBillCategory(db.Model):
    __tablename__ = 'master_bill_categories'

    id = db.Column(db.String(32), primary_key=True)
    name = db.Column(db.String(64), nullable=False, unique=True)
    color_code = db.Column(db.String(16), nullable=True)
    monthly_budget = db.Column(db.Float, default=0.0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'colorCode': self.color_code,
            'monthlyBudget': self.monthly_budget
        }

class UserProfile(db.Model):
    __tablename__ = 'user_profiles'

    id = db.Column(db.String(36), primary_key=True)
    username = db.Column(db.String(64), nullable=False, unique=True)
    display_name = db.Column(db.String(128), nullable=False)
    email = db.Column(db.String(255), nullable=False)
    currency = db.Column(db.String(10), default='INR')
    currency_symbol = db.Column(db.String(5), default='₹')
    theme = db.Column(db.String(32), default='dark-obsidian')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'displayName': self.display_name,
            'email': self.email,
            'currency': self.currency,
            'currencySymbol': self.currency_symbol,
            'theme': self.theme
        }

class ActivityLog(db.Model):
    __tablename__ = 'activity_logs'

    id = db.Column(db.String(36), primary_key=True)
    user_id = db.Column(db.String(36), db.ForeignKey('user_profiles.id', ondelete='SET NULL'), nullable=True)
    domain = db.Column(db.String(32), nullable=False)
    action_type = db.Column(db.String(64), nullable=False)
    entity_id = db.Column(db.String(64), nullable=True)
    entity_title = db.Column(db.String(255), nullable=True)
    amount = db.Column(db.Float, nullable=True)
    details = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'userId': self.user_id,
            'domain': self.domain,
            'actionType': self.action_type,
            'entityId': self.entity_id,
            'entityTitle': self.entity_title,
            'amount': self.amount,
            'details': self.details,
            'createdAt': self.created_at.isoformat() if self.created_at else None
        }

class MediaReview(db.Model):
    __tablename__ = 'media_reviews'

    id = db.Column(db.String(36), primary_key=True)
    user_id = db.Column(db.String(36), db.ForeignKey('user_profiles.id', ondelete='SET NULL'), nullable=True)
    media_id = db.Column(db.String(36), nullable=False)
    media_title = db.Column(db.String(255), nullable=False)
    category = db.Column(db.String(32), nullable=False)
    rating = db.Column(db.Float, nullable=False)
    review_text = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'userId': self.user_id,
            'mediaId': self.media_id,
            'mediaTitle': self.media_title,
            'category': self.category,
            'rating': self.rating,
            'reviewText': self.review_text,
            'createdAt': self.created_at.isoformat() if self.created_at else None
        }
