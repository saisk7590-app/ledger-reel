import sys, os, datetime
from pathlib import Path

# Add backend directory to path
backend_dir = Path(r'd:\Projects\ledger-reel\full-stack\backend')
sys.path.insert(0, str(backend_dir))

from app import create_app, db
from app.models.bill import BillService, BillLog
import openpyxl

excel_path = r'D:\Projects\ledger-reel\Bills_and_Entertainment_Tracker.xlsx'
wb = openpyxl.load_workbook(excel_path, data_only=True)

app = create_app()

with app.app_context():
    print('Connecting to database:', app.config['SQLALCHEMY_DATABASE_URI'])

    # 1. Clear existing bill data so we populate with user's exact Excel data
    BillLog.query.delete()
    BillService.query.delete()
    db.session.commit()
    print('Cleared existing bill services and logs.')

    services_to_add = {}
    logs_to_add = []

    # --- 1. OTT Monthly ---
    s_monthly = wb['OTT Monthly']
    monthly_svcs = [(1, 'Netflix'), (8, 'Airtel Xstream')]
    for col_idx, svc_name in monthly_svcs:
        logs_for_svc = []
        for r in range(3, s_monthly.max_row + 1):
            amt = s_monthly.cell(row=r, column=col_idx).value
            pdate = s_monthly.cell(row=r, column=col_idx + 1).value
            status = s_monthly.cell(row=r, column=col_idx + 3).value
            notes = s_monthly.cell(row=r, column=col_idx + 6).value
            if amt is not None and str(amt).strip() != '':
                date_str = pdate.strftime('%Y-%m-%d') if isinstance(pdate, datetime.datetime) else str(pdate)
                m_name = pdate.strftime('%B') if isinstance(pdate, datetime.datetime) else 'Payment'
                logs_for_svc.append({
                    'amount': float(amt),
                    'date': date_str,
                    'month': m_name,
                    'status': status or 'Paid',
                    'notes': str(notes or '').strip()
                })

        if logs_for_svc:
            latest = logs_for_svc[-1]
            earliest = logs_for_svc[0]
            # active cost is latest non-zero amount
            active_cost = next((l['amount'] for l in reversed(logs_for_svc) if l['amount'] > 0), latest['amount'])
            remark = 'Bundle  includes ETV WIN, ZEE5, SonyLIV, aha etc.' if 'Xstream' in svc_name else 'Resumed after pause'
            safe_id = 'svc_' + svc_name.lower().replace(' ', '_')
            services_to_add[svc_name] = BillService(
                id=safe_id,
                name=svc_name,
                category='OTT',
                cost=active_cost,
                cycle='Monthly',
                status='Active',
                start_date=earliest['date'],
                next_renewal='2026-12-01',
                remark=remark
            )
            for l in logs_for_svc:
                logs_to_add.append(BillLog(
                    service_name=svc_name,
                    month=l['month'],
                    amount=l['amount'],
                    status=l['status'],
                    date=l['date'],
                    payment_method='Auto-debit'
                ))

    # --- 2. OTT Yearly ---
    s_yearly = wb['OTT Yearly']
    for r in range(2, s_yearly.max_row + 1):
        platform = s_yearly.cell(row=r, column=1).value
        amount = s_yearly.cell(row=r, column=2).value
        pdate = s_yearly.cell(row=r, column=3).value
        notes = s_yearly.cell(row=r, column=5).value
        status = s_yearly.cell(row=r, column=6).value
        if platform and str(platform).strip() != '':
            p_name = str(platform).strip()
            date_str = pdate.strftime('%Y-%m-%d') if isinstance(pdate, datetime.datetime) else str(pdate)
            m_name = pdate.strftime('%B') if isinstance(pdate, datetime.datetime) else 'Payment'
            amt_val = float(amount)
            # Add to logs
            logs_to_add.append(BillLog(
                service_name=p_name,
                month=m_name,
                amount=amt_val,
                status=status or 'Paid',
                date=date_str,
                payment_method='Card'
            ))

            # Service definition
            # Calculate next renewal: 1 year from payment
            try:
                dt = datetime.datetime.strptime(date_str, '%Y-%m-%d')
                next_ren = dt.replace(year=dt.year + 1).strftime('%Y-%m-%d')
            except Exception:
                next_ren = '2027-01-01'

            safe_id = 'svc_' + p_name.lower().replace(' ', '_')
            services_to_add[p_name] = BillService(
                id=safe_id,
                name=p_name,
                category='OTT',
                cost=amt_val,
                cycle='Yearly',
                status='Active',
                start_date=date_str,
                next_renewal=next_ren,
                remark=str(notes or '').strip()
            )

    # --- 3. Recharges ---
    s_recharge = wb['Recharges']
    for r in range(2, s_recharge.max_row + 1):
        service = s_recharge.cell(row=r, column=1).value
        amount = s_recharge.cell(row=r, column=2).value
        pdate = s_recharge.cell(row=r, column=3).value
        validity = s_recharge.cell(row=r, column=4).value
        notes = s_recharge.cell(row=r, column=6).value
        rtype = s_recharge.cell(row=r, column=7).value
        if service and str(service).strip() != '':
            svc_name = str(service).strip()
            date_str = pdate.strftime('%Y-%m-%d') if isinstance(pdate, datetime.datetime) else str(pdate)
            m_name = pdate.strftime('%B') if isinstance(pdate, datetime.datetime) else 'Payment'
            amt_val = float(amount)

            logs_to_add.append(BillLog(
                service_name=svc_name,
                month=m_name,
                amount=amt_val,
                status='Paid',
                date=date_str,
                payment_method='UPI'
            ))

            cat = 'Utilities' if svc_name in ['ACTfibre', 'Tata Sky'] else 'Recharges'
            # Determine renewal
            try:
                dt = datetime.datetime.strptime(date_str, '%Y-%m-%d')
                if validity:
                    next_ren = (dt + datetime.timedelta(days=int(validity))).strftime('%Y-%m-%d')
                else:
                    next_ren = (dt + datetime.timedelta(days=30)).strftime('%Y-%m-%d')
            except Exception:
                next_ren = '2027-01-01'

            cycle = 'Yearly' if validity and int(validity) >= 300 else ('Monthly' if not validity else 'Quarterly')
            
            # If not one-time charge, set as main service
            if str(rtype).strip() != 'One-time charge' or svc_name not in services_to_add:
                safe_id = 'svc_' + svc_name.lower().replace(' ', '_')
                services_to_add[svc_name] = BillService(
                    id=safe_id,
                    name=svc_name,
                    category=cat,
                    cost=amt_val,
                    cycle=cycle,
                    status='Active',
                    start_date=date_str,
                    next_renewal=next_ren,
                    remark=str(notes or '').strip()
                )

    # Add all to db
    for svc in services_to_add.values():
        db.session.add(svc)
    for log in logs_to_add:
        db.session.add(log)

    db.session.commit()
    print(f'Successfully imported {len(services_to_add)} services and {len(logs_to_add)} payment logs into PostgreSQL!')
