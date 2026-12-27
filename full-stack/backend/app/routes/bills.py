from flask import Blueprint, jsonify, request
import uuid
import re
from datetime import datetime
from app import db
from app.models.bill import (
    BillService,
    BillLog,
    BillReminder,
    MonthlySpendingSummary,
    YearlySpendingSummary,
    ServiceComparison,
)

bills_bp = Blueprint('bills', __name__)

def norm_str(s):
    return re.sub(r'[^a-z0-9]', '', (s or '').lower())

def recompute_bills_summaries():
    """
    Dynamically recalculate and persist:
    1. MonthlySpendingSummary (for active years, e.g. 2026)
    2. YearlySpendingSummary (2026 actuals + 2027-2031 projections)
    3. ServiceComparison (per-service actual 2026 + 2027-2031 projections)
    """
    try:
        services_list = BillService.query.all()
        services = {s.name: s for s in services_list}
        norm_services = {norm_str(s.name): s for s in services_list}
        all_logs = BillLog.query.order_by(BillLog.date).all()

        KNOWN_CATEGORIES = {
            'actfibre': 'Utilities',
            'act': 'Utilities',
            'tatasky': 'Utilities',
            'airtel': 'Recharges',
            'jio': 'Recharges',
            'netflix': 'OTT',
            'airtelxstream': 'OTT',
            'crunchyroll': 'OTT',
            'etvwin': 'OTT',
            'jiohotstar': 'OTT',
        }

        def get_category_for_service(sname):
            k = norm_str(sname)
            if k in norm_services:
                return norm_services[k].category
            return KNOWN_CATEGORIES.get(k, 'OTT')

        def parse_year_month(date_str, month_str, default_year=2026):
            y, m = 0, 0
            if date_str:
                parts = re.split(r'[-/]', str(date_str).strip())
                if len(parts) >= 2:
                    if parts[0].isdigit() and len(parts[0]) == 4:
                        y = int(parts[0])
                        m = int(parts[1]) if parts[1].isdigit() else 0
                    elif len(parts) >= 3 and parts[2].isdigit() and len(parts[2]) == 4:
                        y = int(parts[2])
                        m = int(parts[1]) if parts[1].isdigit() else 0
            if m < 1 or m > 12:
                m_lower = (month_str or '').lower().strip()
                month_lookup = {
                    'jan': 1, 'january': 1, 'feb': 2, 'february': 2,
                    'mar': 3, 'march': 3, 'apr': 4, 'april': 4,
                    'may': 5, 'jun': 6, 'june': 6,
                    'jul': 7, 'july': 7, 'aug': 8, 'august': 8,
                    'sep': 9, 'september': 9, 'oct': 10, 'october': 10,
                    'nov': 11, 'november': 11, 'dec': 12, 'december': 12
                }
                m = month_lookup.get(m_lower, 0)
                if not y:
                    y = default_year
            return y, m

        years = set([2026])
        for l in all_logs:
            y, _ = parse_year_month(l.date, l.month, 2026)
            if y:
                years.add(y)

        month_names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

        # 1. Update MonthlySpendingSummary
        for yr in sorted(years):
            months_data = {m: {'ott': 0.0, 'recharges': 0.0, 'utilities': 0.0, 'total': 0.0, 'notes': []} for m in range(1, 13)}
            
            for l in all_logs:
                y, m = parse_year_month(l.date, l.month, yr)
                if y == yr and 1 <= m <= 12:
                    cat = get_category_for_service(l.service_name)
                    amt = float(l.amount or 0)
                    if cat == 'OTT':
                        months_data[m]['ott'] += amt
                    elif cat == 'Recharges':
                        months_data[m]['recharges'] += amt
                    elif cat == 'Utilities':
                        months_data[m]['utilities'] += amt
                    months_data[m]['total'] += amt

                    if l.status == 'Paused':
                        months_data[m]['notes'].append(f"{l.service_name} (Paused)")
                    elif amt > 0:
                        months_data[m]['notes'].append(f"{l.service_name} (₹{amt:,.0f})")

            for m_num in range(1, 13):
                m_name = month_names[m_num - 1]
                data = months_data[m_num]
                notes_str = ', '.join(data['notes']) if data['notes'] else ''
                
                record = MonthlySpendingSummary.query.filter_by(year=yr, month_num=m_num).first()
                if not record:
                    record = MonthlySpendingSummary(
                        id=str(uuid.uuid4()),
                        year=yr,
                        month=m_name,
                        month_num=m_num,
                        ott_amount=round(data['ott'], 2),
                        recharges_amount=round(data['recharges'], 2),
                        utilities_amount=round(data['utilities'], 2),
                        total_amount=round(data['total'], 2),
                        notes=notes_str
                    )
                    db.session.add(record)
                else:
                    record.ott_amount = round(data['ott'], 2)
                    record.recharges_amount = round(data['recharges'], 2)
                    record.utilities_amount = round(data['utilities'], 2)
                    record.total_amount = round(data['total'], 2)
                    record.notes = notes_str

        # 2. Update YearlySpendingSummary (2026 actuals + 2027..2031 projections)
        logs_2026 = []
        for l in all_logs:
            y, _ = parse_year_month(l.date, l.month, 2026)
            if y == 2026:
                logs_2026.append(l)

        act_ott = sum(float(l.amount) for l in logs_2026 if get_category_for_service(l.service_name) == 'OTT')
        act_rech = sum(float(l.amount) for l in logs_2026 if get_category_for_service(l.service_name) == 'Recharges')
        act_util = sum(float(l.amount) for l in logs_2026 if get_category_for_service(l.service_name) == 'Utilities')
        other_amt = sum(float(l.amount) for l in logs_2026 if get_category_for_service(l.service_name) not in ['OTT', 'Recharges', 'Utilities'])
        act_tot = act_ott + act_rech + act_util + other_amt

        rec_2026 = YearlySpendingSummary.query.filter_by(year=2026).first()
        if not rec_2026:
            rec_2026 = YearlySpendingSummary(
                id=str(uuid.uuid4()),
                year=2026,
                ott_total=round(act_ott, 2),
                recharge_total=round(act_rech, 2),
                utilities_total=round(act_util, 2),
                overall_total=round(act_tot, 2),
                is_projected=False,
                notes='2026 Actual payments logged'
            )
            db.session.add(rec_2026)
        else:
            rec_2026.ott_total = round(act_ott, 2)
            rec_2026.recharge_total = round(act_rech, 2)
            rec_2026.utilities_total = round(act_util, 2)
            rec_2026.overall_total = round(act_tot, 2)
            rec_2026.is_projected = False
            rec_2026.notes = '2026 Actual payments logged'

        proj_ott_annual = sum(
            s.cost * (12 if s.cycle == 'Monthly' else 4 if s.cycle == 'Quarterly' else 1)
            for s in services.values() if s.category == 'OTT' and s.status == 'Active'
        )
        proj_rech_annual = sum(
            s.cost * (12 if s.cycle == 'Monthly' else 4 if s.cycle == 'Quarterly' else 1)
            for s in services.values() if s.category == 'Recharges' and s.status == 'Active'
        )
        proj_util_annual = sum(
            s.cost * (12 if s.cycle == 'Monthly' else 4 if s.cycle == 'Quarterly' else 1)
            for s in services.values() if s.category == 'Utilities' and s.status == 'Active'
        )
        proj_tot_annual = proj_ott_annual + proj_rech_annual + proj_util_annual

        for yr in range(2027, 2032):
            rec_proj = YearlySpendingSummary.query.filter_by(year=yr).first()
            if not rec_proj:
                rec_proj = YearlySpendingSummary(
                    id=str(uuid.uuid4()),
                    year=yr,
                    ott_total=round(proj_ott_annual, 2),
                    recharge_total=round(proj_rech_annual, 2),
                    utilities_total=round(proj_util_annual, 2),
                    overall_total=round(proj_tot_annual, 2),
                    is_projected=True,
                    notes='Projected full-year recurring spend'
                )
                db.session.add(rec_proj)
            else:
                rec_proj.ott_total = round(proj_ott_annual, 2)
                rec_proj.recharge_total = round(proj_rech_annual, 2)
                rec_proj.utilities_total = round(proj_util_annual, 2)
                rec_proj.overall_total = round(proj_tot_annual, 2)
                rec_proj.is_projected = True

        # 3. Update ServiceComparison for each service
        for name, s in services.items():
            ann = s.cost * (12 if s.cycle == 'Monthly' else 4 if s.cycle == 'Quarterly' else 1)
            s_norm = norm_str(name)
            y2026 = sum(
                float(l.amount) for l in all_logs
                if norm_str(l.service_name) == s_norm and parse_year_month(l.date, l.month, 2026)[0] == 2026
            )
            multi_year = y2026 + (ann * 5)

            cmp_rec = ServiceComparison.query.filter_by(service_name=name).first()
            if not cmp_rec:
                cmp_rec = ServiceComparison(
                    id=str(uuid.uuid4()),
                    service_name=name,
                    category=s.category,
                    cycle=s.cycle,
                    rate=s.cost,
                    y2026=round(y2026, 2),
                    y2027=round(ann, 2),
                    y2028=round(ann, 2),
                    y2029=round(ann, 2),
                    y2030=round(ann, 2),
                    y2031=round(ann, 2),
                    multi_year_total=round(multi_year, 2)
                )
                db.session.add(cmp_rec)
            else:
                cmp_rec.category = s.category
                cmp_rec.cycle = s.cycle
                cmp_rec.rate = s.cost
                cmp_rec.y2026 = round(y2026, 2)
                cmp_rec.y2027 = round(ann, 2)
                cmp_rec.y2028 = round(ann, 2)
                cmp_rec.y2029 = round(ann, 2)
                cmp_rec.y2030 = round(ann, 2)
                cmp_rec.y2031 = round(ann, 2)
                cmp_rec.multi_year_total = round(multi_year, 2)

        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print('[recompute_bills_summaries] Error:', e)

@bills_bp.route('/recompute', methods=['POST'])
def trigger_recompute():
    recompute_bills_summaries()
    return jsonify({'status': 'ok', 'message': 'Bills summaries recomputed successfully'}), 200

@bills_bp.route('/services', methods=['GET'])
def get_services():
    services = BillService.query.order_by(BillService.category, BillService.name).all()
    return jsonify([s.to_dict() for s in services]), 200

@bills_bp.route('/services', methods=['POST'])
def create_service():
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    if not name:
        return jsonify({'error': 'Service name is required'}), 400

    # If service already exists by name, update it; otherwise create new
    service = BillService.query.filter_by(name=name).first()
    if not service:
        service = BillService(
            id=data.get('id') or str(uuid.uuid4()),
            name=name,
            category=data.get('category', 'OTT'),
            cost=float(data.get('cost', 0)),
            cycle=data.get('cycle', 'Monthly'),
            status=data.get('status', 'Active'),
            next_renewal=data.get('nextRenewal') or data.get('next_renewal'),
            start_date=data.get('startDate') or data.get('start_date'),
            remark=data.get('remark')
        )
        db.session.add(service)
    else:
        if 'category' in data: service.category = data['category']
        if 'cost' in data: service.cost = float(data['cost'])
        if 'cycle' in data: service.cycle = data['cycle']
        if 'status' in data: service.status = data['status']
        if 'nextRenewal' in data: service.next_renewal = data['nextRenewal']
        elif 'next_renewal' in data: service.next_renewal = data['next_renewal']
        if 'startDate' in data: service.start_date = data['startDate']
        elif 'start_date' in data: service.start_date = data['start_date']
        if 'remark' in data: service.remark = data['remark']

    db.session.commit()
    recompute_bills_summaries()
    return jsonify(service.to_dict()), 201

@bills_bp.route('/services/<service_id>', methods=['GET'])
def get_service(service_id):
    service = BillService.query.get(service_id) or BillService.query.filter_by(name=service_id).first()
    if not service:
        return jsonify({'error': 'Service not found'}), 404
    return jsonify(service.to_dict()), 200

@bills_bp.route('/services/<service_id>', methods=['PUT'])
def update_service(service_id):
    service = BillService.query.get(service_id) or BillService.query.filter_by(name=service_id).first()
    if not service:
        return jsonify({'error': 'Service not found'}), 404
    data = request.get_json() or {}
    if 'name' in data: service.name = data['name']
    if 'category' in data: service.category = data['category']
    if 'cost' in data: service.cost = float(data['cost'])
    if 'cycle' in data: service.cycle = data['cycle']
    if 'status' in data: service.status = data['status']
    if 'nextRenewal' in data: service.next_renewal = data['nextRenewal']
    elif 'next_renewal' in data: service.next_renewal = data['next_renewal']
    if 'startDate' in data: service.start_date = data['startDate']
    elif 'start_date' in data: service.start_date = data['start_date']
    if 'remark' in data: service.remark = data['remark']
    db.session.commit()
    recompute_bills_summaries()
    return jsonify(service.to_dict()), 200

@bills_bp.route('/services/<service_id>', methods=['DELETE'])
def delete_service(service_id):
    service = BillService.query.get(service_id) or BillService.query.filter_by(name=service_id).first()
    if not service:
        return jsonify({'error': 'Service not found'}), 404
    db.session.delete(service)
    db.session.commit()
    recompute_bills_summaries()
    return jsonify({'message': 'Deleted successfully'}), 200

@bills_bp.route('/status', methods=['GET'])
def get_bills_status():
    services_count = BillService.query.count()
    logs_count = BillLog.query.count()
    return jsonify({
        'status': 'online',
        'database': 'PostgreSQL (pgAdmin 4)',
        'db_name': 'ledger_reel_db',
        'services_count': services_count,
        'logs_count': logs_count
    }), 200

@bills_bp.route('/logs', methods=['GET'])
def get_bill_logs():
    logs = BillLog.query.order_by(BillLog.date.desc()).all()
    return jsonify([log.to_dict() for log in logs]), 200

def get_next_bill_id():
    """Generate next bill ID in sequential 'bill001', 'bill002', ... format."""
    logs = BillLog.query.all()
    max_num = 0
    for l in logs:
        if l.id and l.id.startswith('bill'):
            num_part = l.id[4:]
            if num_part.isdigit():
                max_num = max(max_num, int(num_part))
    return f"bill{max_num + 1:03d}"

def get_next_bill_reminder_id():
    """Generate next bill reminder ID in sequential 'BREM001', 'BREM002' format."""
    rems = BillReminder.query.all()
    max_num = 0
    for r in rems:
        if r.id and r.id.startswith('BREM'):
            num_part = r.id[4:]
            if num_part.isdigit():
                max_num = max(max_num, int(num_part))
    return f"BREM{max_num + 1:03d}"

def advance_service_renewal(service_name, payment_date, explicit_next_renewal=None, explicit_status=None, log_status=None, cycle=None):
    """
    When a bill is paid or logged, update the service's next_renewal and status in BillService.
    - If user explicitly enters/overrides Next Due date (like in Excel 'Due Date Override'): use it!
    - If cycle has custom days (e.g., 84 days, 56 days, 28 days, 196 days): add exact days!
    - Otherwise, compute smart renewal date based on cycle (ACTfibre: 180 days, Monthly: +1 month, etc.)
    - If status is 'Paused' (like Netflix in Aug/Sep), set service status to 'Paused'.
    """
    if not service_name:
        return
    norm_target = norm_str(service_name)
    all_svcs = BillService.query.all()
    target_svc = None
    # Pass 1: exact normalized name match first (prevents 'Airtel Xstream' matching 'Airtel')
    for s in all_svcs:
        if norm_str(s.name) == norm_target:
            target_svc = s
            break
    # Pass 2: fallback to longest substring match only if no exact match
    if not target_svc:
        matches = [s for s in all_svcs if norm_target in norm_str(s.name) or norm_str(s.name) in norm_target]
        if matches:
            target_svc = max(matches, key=lambda s: len(norm_str(s.name)))
    if not target_svc:
        return

    if cycle:
        target_svc.cycle = cycle

    # 1. Next Renewal Date
    has_valid_explicit = False
    if explicit_next_renewal and len(str(explicit_next_renewal).strip()) >= 8:
        exp_str = str(explicit_next_renewal).strip()[:10]
        pay_str = str(payment_date).strip()[:10] if payment_date else ''
        # Only accept explicit next renewal if it is strictly in the future (after payment date)
        if not pay_str or exp_str > pay_str:
            target_svc.next_renewal = exp_str
            has_valid_explicit = True

    if not has_valid_explicit:
        import datetime, re
        cur_ren = None
        if target_svc.next_renewal:
            try:
                cur_ren = datetime.datetime.strptime(target_svc.next_renewal.strip()[:10], '%Y-%m-%d').date()
            except Exception:
                cur_ren = None

        pay_d = None
        if payment_date:
            try:
                pay_d = datetime.datetime.strptime(payment_date.strip()[:10], '%Y-%m-%d').date()
            except Exception:
                pay_d = datetime.date.today()
        else:
            pay_d = datetime.date.today()

        if cur_ren and cur_ren >= pay_d:
            base_d = cur_ren
        else:
            base_d = pay_d

        s_lower = target_svc.name.lower()
        c_lower = (cycle or target_svc.cycle or '').lower()

        # Check for explicit days (e.g. 84 days, 56 days, 28 days, 196 days, 180 days)
        m_days = re.search(r'(\d+)\s*(?:day|d)?', c_lower)
        if 'act' in s_lower or '180' in c_lower:
            # ACTfibre 180-day cycle
            next_d = base_d + datetime.timedelta(days=180)
        elif m_days and int(m_days.group(1)) > 1 and int(m_days.group(1)) not in [12]:
            days_count = int(m_days.group(1))
            next_d = base_d + datetime.timedelta(days=days_count)
        elif 'month' in c_lower:
            m = base_d.month + 1
            y = base_d.year
            if m > 12:
                m = 1
                y += 1
            d = min(base_d.day, 28)
            next_d = datetime.date(y, m, d)
        elif 'quarter' in c_lower:
            next_d = base_d + datetime.timedelta(days=90)
        elif 'year' in c_lower or 'annual' in c_lower:
            try:
                next_d = base_d.replace(year=base_d.year + 1)
            except ValueError:
                next_d = base_d + datetime.timedelta(days=365)
        else:
            next_d = base_d + datetime.timedelta(days=30)

        target_svc.next_renewal = next_d.strftime('%Y-%m-%d')

    # 2. Service Status
    if explicit_status:
        target_svc.status = explicit_status
    elif log_status == 'Paused':
        target_svc.status = 'Paused'
    elif target_svc.status == 'Paused' and log_status == 'Paid':
        target_svc.status = 'Active'

    db.session.add(target_svc)

@bills_bp.route('/logs', methods=['POST'])
def create_bill_log():
    try:
        data = request.get_json() or {}
        raw_id = data.get('id')
        user_next_ren = data.get('nextRenewal') or data.get('next_renewal')
        user_status = data.get('serviceStatus') or data.get('service_status')
        user_cycle = data.get('cycle')

        if raw_id and raw_id.startswith('bill') and raw_id[4:].isdigit():
            existing = BillLog.query.get(raw_id)
            if existing:
                if 'service' in data: existing.service_name = data['service']
                elif 'service_name' in data: existing.service_name = data['service_name']
                if 'month' in data: existing.month = data['month']
                if 'amount' in data: existing.amount = float(data['amount'])
                if 'status' in data: existing.status = data['status']
                if 'date' in data: existing.date = data['date']
                if 'paymentMethod' in data: existing.payment_method = data['paymentMethod']
                elif 'payment_method' in data: existing.payment_method = data['payment_method']
                if 'remark' in data: existing.remark = data['remark']
                if user_next_ren: existing.next_renewal = user_next_ren
                
                advance_service_renewal(
                    existing.service_name,
                    existing.date,
                    explicit_next_renewal=user_next_ren,
                    explicit_status=user_status,
                    log_status=existing.status,
                    cycle=user_cycle
                )
                db.session.commit()
                recompute_bills_summaries()
                return jsonify(existing.to_dict()), 200
            log_id = raw_id
        else:
            log_id = get_next_bill_id()

        service_name = data.get('service') or data.get('service_name', '')
        # Resolve service_id for FK (exact match first to avoid 'Airtel Xstream' matching 'Airtel')
        svc_match = None
        if service_name:
            norm_name = norm_str(service_name)
            all_svcs = BillService.query.all()
            for s in all_svcs:
                if norm_str(s.name) == norm_name:
                    svc_match = s
                    break
            if not svc_match:
                matches = [s for s in all_svcs if norm_name in norm_str(s.name) or norm_str(s.name) in norm_name]
                if matches:
                    svc_match = max(matches, key=lambda s: len(norm_str(s.name)))
        svc_id = data.get('serviceId') or (svc_match.id if svc_match else 'svc_actfibre')
        cat_id = svc_match.category_id if svc_match else None

        pm_raw = data.get('paymentMethod') or data.get('payment_method')
        pm_id = 'pm_upi'
        if pm_raw:
            pm_lower = pm_raw.lower()
            if 'auto' in pm_lower: pm_id = 'pm_auto_debit'
            elif 'card' in pm_lower: pm_id = 'pm_card'
            elif 'net' in pm_lower: pm_id = 'pm_net_banking'
            elif 'cash' in pm_lower: pm_id = 'pm_cash'

        log = BillLog(
            id=log_id,
            service_id=svc_id,
            service_name=service_name,
            category_id=cat_id,
            month=data.get('month', ''),
            amount=float(data.get('amount', 0)),
            status=data.get('status', 'Paid'),
            date=data.get('date', ''),
            payment_method=pm_raw,
            payment_method_id=pm_id,
            next_renewal=user_next_ren,
            remark=data.get('remark')
        )
        db.session.add(log)
        advance_service_renewal(
            log.service_name,
            log.date,
            explicit_next_renewal=user_next_ren,
            explicit_status=user_status,
            log_status=log.status,
            cycle=user_cycle
        )
        db.session.commit()
        recompute_bills_summaries()
        return jsonify(log.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@bills_bp.route('/logs/<log_id>', methods=['PUT'])
def update_bill_log(log_id):
    log = BillLog.query.get(log_id)
    if not log:
        return jsonify({'error': 'Log not found'}), 404
    data = request.get_json() or {}
    if 'service' in data: log.service_name = data['service']
    elif 'service_name' in data: log.service_name = data['service_name']
    if 'month' in data: log.month = data['month']
    if 'amount' in data: log.amount = float(data['amount'])
    if 'status' in data: log.status = data['status']
    if 'date' in data: log.date = data['date']
    if 'paymentMethod' in data: log.payment_method = data['paymentMethod']
    elif 'payment_method' in data: log.payment_method = data['payment_method']
    if 'nextRenewal' in data: log.next_renewal = data['nextRenewal']
    elif 'next_renewal' in data: log.next_renewal = data['next_renewal']
    if 'remark' in data: log.remark = data['remark']

    user_next_ren = data.get('nextRenewal') or data.get('next_renewal')
    user_status = data.get('serviceStatus') or data.get('service_status')
    user_cycle = data.get('cycle')
    advance_service_renewal(
        log.service_name,
        log.date,
        explicit_next_renewal=user_next_ren,
        explicit_status=user_status,
        log_status=log.status,
        cycle=user_cycle
    )
    db.session.commit()
    recompute_bills_summaries()
    return jsonify(log.to_dict()), 200

@bills_bp.route('/logs/<log_id>', methods=['DELETE'])
def delete_bill_log(log_id):
    log = BillLog.query.get(log_id)
    if not log:
        return jsonify({'error': 'Log not found'}), 404
    db.session.delete(log)
    db.session.commit()
    recompute_bills_summaries()
    return jsonify({'message': 'Log deleted successfully'}), 200

@bills_bp.route('/monthly-spending', methods=['GET'])
def get_monthly_spending():
    year = request.args.get('year', 2026, type=int)
    records = MonthlySpendingSummary.query.filter_by(year=year).order_by(MonthlySpendingSummary.month_num).all()
    return jsonify([r.to_dict() for r in records]), 200

@bills_bp.route('/yearly-summary', methods=['GET'])
def get_yearly_summary():
    records = YearlySpendingSummary.query.order_by(YearlySpendingSummary.year).all()
    return jsonify([r.to_dict() for r in records]), 200

@bills_bp.route('/service-comparison', methods=['GET'])
def get_service_comparison():
    records = ServiceComparison.query.order_by(ServiceComparison.category, ServiceComparison.service_name).all()
    return jsonify([r.to_dict() for r in records]), 200

@bills_bp.route('/notifications', methods=['GET'])
def get_live_notifications():
    notifications = []
    today = datetime.now()
    
    # 1. Upcoming renewals within 30 days or overdue
    services = BillService.query.all()
    for s in services:
        if s.next_renewal:
            try:
                ren_date = datetime.strptime(s.next_renewal, '%Y-%m-%d')
                days_left = (ren_date - today).days + 1
                if days_left == 0:
                    notifications.append({
                        'icon': '🚨',
                        'text': f'{s.name} renewal due today',
                        'detail': f'₹{s.cost:,.0f} · {s.cycle} renewal',
                        'cat': 'Bills',
                        'urgency': 'high'
                    })
                elif 0 < days_left <= 7:
                    notifications.append({
                        'icon': '⏰',
                        'text': f'{s.name} renews in {days_left} day{"s" if days_left > 1 else ""}',
                        'detail': f'₹{s.cost:,.0f} due on {s.next_renewal}',
                        'cat': 'Bills',
                        'urgency': 'medium'
                    })
                elif 7 < days_left <= 30:
                    notifications.append({
                        'icon': '📅',
                        'text': f'{s.name} upcoming renewal',
                        'detail': f'₹{s.cost:,.0f} due on {s.next_renewal} ({days_left} days left)',
                        'cat': 'Bills',
                        'urgency': 'low'
                    })
                elif days_left < 0:
                    notifications.append({
                        'icon': '⚠️',
                        'text': f'{s.name} renewal is overdue',
                        'detail': f'₹{s.cost:,.0f} was due {abs(days_left)} days ago',
                        'cat': 'Bills',
                        'urgency': 'high'
                    })
            except Exception:
                pass

    # 2. Status & bundle alerts
    for s in services:
        if s.remark and 'bundle' in s.remark.lower():
            notifications.append({
                'icon': '🎁',
                'text': f'{s.name} Bundle Active',
                'detail': s.remark,
                'cat': 'Offers',
                'urgency': 'low'
            })
            
    # 3. System database status (real)
    notifications.append({
        'icon': '🐘',
        'text': 'PostgreSQL Connected',
        'detail': f'Database ledger_reel_db on localhost:5432 · {len(services)} services active',
        'cat': 'System',
        'urgency': 'info'
    })

    return jsonify(notifications), 200

# ==================== REMINDERS ENDPOINTS ====================

@bills_bp.route('/reminders', methods=['GET'])
def get_bill_reminders():
    reminders = BillReminder.query.order_by(BillReminder.date.asc()).all()
    return jsonify([r.to_dict() for r in reminders]), 200

@bills_bp.route('/reminders', methods=['POST'])
def create_bill_reminder():
    data = request.get_json() or {}
    title = data.get('title')
    date = data.get('date')
    if not title or not date:
        return jsonify({'error': 'Title and date are required'}), 400

    service_name = data.get('serviceName') or data.get('service_name')
    svc_id = data.get('serviceId')
    if not svc_id and service_name:
        for s in BillService.query.all():
            if norm_str(s.name) == norm_str(service_name):
                svc_id = s.id
                break

    rem = BillReminder(
        id=data.get('id') or get_next_bill_reminder_id(),
        title=title,
        date=date,
        service_id=svc_id,
        service_name=service_name,
        amount=float(data.get('amount') or 0.0),
        notes=data.get('notes'),
        is_completed=bool(data.get('isCompleted', False))
    )
    db.session.add(rem)
    db.session.commit()
    return jsonify(rem.to_dict()), 201

@bills_bp.route('/reminders/<rem_id>', methods=['PUT'])
def update_bill_reminder(rem_id):
    rem = BillReminder.query.get(rem_id)
    if not rem:
        return jsonify({'error': 'Reminder not found'}), 404

    data = request.get_json() or {}
    if 'title' in data:
        rem.title = data['title']
    if 'date' in data:
        rem.date = data['date']
    if 'serviceId' in data:
        rem.service_id = data['serviceId']
    if 'serviceName' in data:
        rem.service_name = data['serviceName']
    if 'amount' in data:
        rem.amount = float(data['amount'] or 0.0)
    if 'notes' in data:
        rem.notes = data['notes']
    if 'isCompleted' in data:
        rem.is_completed = bool(data['isCompleted'])

    db.session.commit()
    return jsonify(rem.to_dict()), 200

@bills_bp.route('/reminders/<rem_id>', methods=['DELETE'])
def delete_bill_reminder(rem_id):
    rem = BillReminder.query.get(rem_id)
    if not rem:
        return jsonify({'error': 'Reminder not found'}), 404

    db.session.delete(rem)
    db.session.commit()
    return jsonify({'message': 'Reminder deleted successfully', 'id': rem_id}), 200
