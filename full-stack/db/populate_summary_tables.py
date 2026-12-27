import sys
from pathlib import Path
backend_dir = Path(r'd:\Projects\ledger-reel\full-stack\backend')
sys.path.insert(0, str(backend_dir))

from app import create_app, db
from app.models.bill import BillService, BillLog, MonthlySpendingSummary, YearlySpendingSummary, ServiceComparison
from collections import defaultdict

app = create_app()

with app.app_context():
    print('Updating summary tables for 2026-2031 (2026 Actuals + 2027-2031 Projections)...')
    db.create_all()

    # Clear existing summaries to re-populate cleanly
    MonthlySpendingSummary.query.delete()
    YearlySpendingSummary.query.delete()
    ServiceComparison.query.delete()
    db.session.commit()

    services = {s.name: s for s in BillService.query.all()}
    logs = BillLog.query.filter(BillLog.date.like('2026%')).order_by(BillLog.date).all()

    # 1. Compute Monthly Spending for 2026 (Jan to Dec)
    month_names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    months_data = {m: {'ott': 0.0, 'recharges': 0.0, 'utilities': 0.0, 'total': 0.0, 'notes': []} for m in range(1, 13)}

    for l in logs:
        parts = l.date.split('-')
        y = int(parts[0])
        m = int(parts[1])
        if y == 2026:
            svc = services.get(l.service_name)
            cat = svc.category if svc else 'OTT'
            amt = float(l.amount)
            if cat == 'OTT':
                months_data[m]['ott'] += amt
            elif cat == 'Recharges':
                months_data[m]['recharges'] += amt
            elif cat == 'Utilities':
                months_data[m]['utilities'] += amt
            months_data[m]['total'] += amt
            if l.status == 'Paused':
                months_data[m]['notes'].append(f"{l.service_name} (Paused)")
            elif amt > 1000:
                months_data[m]['notes'].append(f"{l.service_name} (₹{amt:,.0f})")

    for m_num in range(1, 13):
        m_name = month_names[m_num - 1]
        data = months_data[m_num]
        notes_str = ', '.join(data['notes']) if data['notes'] else ''
        ms = MonthlySpendingSummary(
            year=2026,
            month=m_name,
            month_num=m_num,
            ott_amount=round(data['ott'], 2),
            recharges_amount=round(data['recharges'], 2),
            utilities_amount=round(data['utilities'], 2),
            total_amount=round(data['total'], 2),
            notes=notes_str
        )
        db.session.add(ms)

    # 2. Compute Yearly Summary for 2026-2031
    act_ott_2026 = sum(months_data[m]['ott'] for m in range(1, 13))
    act_rech_2026 = sum(months_data[m]['recharges'] for m in range(1, 13))
    act_util_2026 = sum(months_data[m]['utilities'] for m in range(1, 13))
    act_tot_2026 = act_ott_2026 + act_rech_2026 + act_util_2026

    # 2026 Record (Real Actuals)
    db.session.add(YearlySpendingSummary(
        year=2026,
        ott_total=round(act_ott_2026, 2),
        recharge_total=round(act_rech_2026, 2),
        utilities_total=round(act_util_2026, 2),
        overall_total=round(act_tot_2026, 2),
        is_projected=False,
        notes='2026 Actual payments logged'
    ))

    # Compute projected annual baseline for active recurring services
    proj_ott_annual = 0.0
    proj_rech_annual = 0.0
    proj_util_annual = 0.0
    svc_annual_proj = {}

    for name, s in services.items():
        if s.cycle == 'Monthly':
            ann = s.cost * 12
        elif s.cycle == 'Quarterly':
            ann = s.cost * 4
        else: # Yearly
            ann = s.cost * 1
        svc_annual_proj[name] = round(ann, 2)
        if s.category == 'OTT':
            proj_ott_annual += ann
        elif s.category == 'Recharges':
            proj_rech_annual += ann
        elif s.category == 'Utilities':
            proj_util_annual += ann

    proj_tot_annual = proj_ott_annual + proj_rech_annual + proj_util_annual

    # Add Projected Years 2027 to 2031
    for yr in range(2027, 2032):
        db.session.add(YearlySpendingSummary(
            year=yr,
            ott_total=round(proj_ott_annual, 2),
            recharge_total=round(proj_rech_annual, 2),
            utilities_total=round(proj_util_annual, 2),
            overall_total=round(proj_tot_annual, 2),
            is_projected=True,
            notes='Projected full-year recurring spend'
        ))

    # 3. Compute Service Comparison for 2026-2031
    svc_2026_actuals = defaultdict(float)
    for l in logs:
        if l.date.startswith('2026'):
            svc_2026_actuals[l.service_name] += float(l.amount)

    for name, s in sorted(services.items()):
        y26 = round(svc_2026_actuals[name], 2)
        ann = svc_annual_proj.get(name, s.cost)
        multi_tot = round(y26 + (ann * 5), 2) # 2026 actual + 2027-2031 (5 years projected)
        sc = ServiceComparison(
            service_name=name,
            category=s.category,
            cycle=s.cycle,
            rate=round(s.cost, 2),
            y2026=y26,
            y2027=round(ann, 2),
            y2028=round(ann, 2),
            y2029=round(ann, 2),
            y2030=round(ann, 2),
            y2031=round(ann, 2),
            multi_year_total=multi_tot
        )
        db.session.add(sc)

    db.session.commit()
    print('Successfully populated tables with 2026-2031 data (2026 Actuals + 2027-2031 Projections, NO 2022)!')
