import uuid
from datetime import datetime
from app import db

class BillService(db.Model):
    __tablename__ = 'bill_services'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = db.Column(db.String(128), nullable=False)
    category = db.Column(db.String(64), nullable=False)
    category_id = db.Column(db.String(32), db.ForeignKey('master_bill_categories.id', ondelete='RESTRICT'), nullable=True)
    cost = db.Column(db.Float, nullable=False)
    cycle = db.Column(db.String(32), nullable=False, default='Monthly')
    status = db.Column(db.String(32), nullable=False, default='Active')
    next_renewal = db.Column(db.String(32), nullable=True)
    start_date = db.Column(db.String(32), nullable=True)
    remark = db.Column(db.String(255), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    logs = db.relationship('BillLog', backref='service_rel', lazy=True, cascade='all, delete-orphan')
    reminders = db.relationship('BillReminder', backref='service_rel', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'category': self.category,
            'categoryId': self.category_id,
            'cost': self.cost,
            'cycle': self.cycle,
            'status': self.status,
            'nextRenewal': self.next_renewal,
            'startDate': self.start_date,
            'remark': self.remark or ''
        }

class BillLog(db.Model):
    __tablename__ = 'bill_logs'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    service_id = db.Column(db.String(36), db.ForeignKey('bill_services.id', ondelete='CASCADE'), nullable=False)
    service_name = db.Column(db.String(128), nullable=False)
    category_id = db.Column(db.String(32), db.ForeignKey('master_bill_categories.id', ondelete='SET NULL'), nullable=True)
    month = db.Column(db.String(32), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(32), nullable=False, default='Paid')
    date = db.Column(db.String(32), nullable=False)
    payment_method = db.Column(db.String(64), nullable=True)
    payment_method_id = db.Column(db.String(32), db.ForeignKey('master_payment_methods.id', ondelete='SET NULL'), nullable=True)
    next_renewal = db.Column(db.String(32), nullable=True)
    remark = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'serviceId': self.service_id,
            'service': self.service_name,
            'month': self.month,
            'amount': self.amount,
            'status': self.status,
            'date': self.date,
            'paymentMethod': self.payment_method or '',
            'paymentMethodId': self.payment_method_id,
            'nextRenewal': self.next_renewal or '',
            'remark': self.remark or ''
        }

class MonthlySpendingSummary(db.Model):
    __tablename__ = 'monthly_spending_summary'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    year = db.Column(db.Integer, nullable=False)
    month = db.Column(db.String(32), nullable=False)
    month_num = db.Column(db.Integer, nullable=False)
    ott_amount = db.Column(db.Float, default=0.0)
    recharges_amount = db.Column(db.Float, default=0.0)
    utilities_amount = db.Column(db.Float, default=0.0)
    total_amount = db.Column(db.Float, default=0.0)
    notes = db.Column(db.String(255), nullable=True)

    def to_dict(self):
        return {
            'id': self.id,
            'year': self.year,
            'month': self.month,
            'monthNum': self.month_num,
            'ott': self.ott_amount,
            'recharges': self.recharges_amount,
            'utilities': self.utilities_amount,
            'total': self.total_amount,
            'notes': self.notes or ''
        }

class YearlySpendingSummary(db.Model):
    __tablename__ = 'yearly_spending_summary'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    year = db.Column(db.Integer, nullable=False, unique=True)
    ott_total = db.Column(db.Float, default=0.0)
    recharge_total = db.Column(db.Float, default=0.0)
    utilities_total = db.Column(db.Float, default=0.0)
    overall_total = db.Column(db.Float, default=0.0)
    is_projected = db.Column(db.Boolean, default=False)
    notes = db.Column(db.String(255), nullable=True)

    def to_dict(self):
        return {
            'id': self.id,
            'year': self.year,
            'ottTotal': self.ott_total,
            'rechargeTotal': self.recharge_total,
            'utilitiesTotal': self.utilities_total,
            'overallTotal': self.overall_total,
            'isProjected': self.is_projected,
            'notes': self.notes or ''
        }

class ServiceComparison(db.Model):
    __tablename__ = 'service_comparisons'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    service_name = db.Column(db.String(128), nullable=False)
    category = db.Column(db.String(64), nullable=False)
    cycle = db.Column(db.String(32), nullable=False)
    rate = db.Column(db.Float, nullable=False)
    y2026 = db.Column(db.Float, default=0.0)
    y2027 = db.Column(db.Float, default=0.0)
    y2028 = db.Column(db.Float, default=0.0)
    y2029 = db.Column(db.Float, default=0.0)
    y2030 = db.Column(db.Float, default=0.0)
    y2031 = db.Column(db.Float, default=0.0)
    multi_year_total = db.Column(db.Float, default=0.0)

    def to_dict(self):
        return {
            'id': self.id,
            'service': self.service_name,
            'category': self.category,
            'cycle': self.cycle,
            'rate': self.rate,
            'y2026': self.y2026,
            'y2027': self.y2027,
            'y2028': self.y2028,
            'y2029': self.y2029,
            'y2030': self.y2030,
            'y2031': self.y2031,
            'multiYearTotal': self.multi_year_total
        }

class BillReminder(db.Model):
    __tablename__ = 'bill_reminders'

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    title = db.Column(db.String(255), nullable=False)
    date = db.Column(db.String(32), nullable=False)
    service_id = db.Column(db.String(36), db.ForeignKey('bill_services.id', ondelete='CASCADE'), nullable=True)
    service_name = db.Column(db.String(128), nullable=True)
    amount = db.Column(db.Float, default=0.0)
    notes = db.Column(db.Text, nullable=True)
    is_completed = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'date': self.date,
            'serviceId': self.service_id,
            'serviceName': self.service_name,
            'amount': self.amount or 0.0,
            'notes': self.notes or '',
            'note': self.notes or '',
            'isCompleted': self.is_completed
        }
