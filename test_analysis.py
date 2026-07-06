import pandas as pd
from datetime import datetime, timedelta

rows = [
    {"id": i, "value": i * 10.5, "category": f"Category {i}", "date": f"2024-{(i%12)+1:02d}-01"}
    for i in range(1, 21)
]
df = pd.DataFrame(rows)
date_col = "date"
value_col = "date"
df[date_col] = pd.to_datetime(df[date_col], errors="coerce")
print("Before pd.to_numeric:", df["date"].dtype, df["date"].iloc[0])
df[value_col] = pd.to_numeric(df[value_col], errors="coerce").fillna(0)
print("After pd.to_numeric:", df["date"].dtype, df["date"].iloc[0])

values = df[value_col].values.astype(float)
last_date = df[date_col].iloc[-1]

print("Type of last_date:", type(last_date))
try:
    forecast_date = last_date + timedelta(days=1)
    print("Success:", forecast_date)
except Exception as e:
    print("Error:", repr(e))
