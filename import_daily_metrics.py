#!/usr/bin/env python3
import pandas as pd
import mysql.connector
from datetime import datetime
import os

# Database connection
db_config = {
    'host': 'localhost',
    'user': 'ksabr_user',
    'password': 'ksabr_pass',
    'database': 'ksabr_db'
}

# Read Excel file
excel_file = '/home/ubuntu/upload/Dailymetrics-2026-02-3-REV0.xlsx'
df = pd.read_excel(excel_file)

print(f"📊 Reading Excel file: {excel_file}")
print(f"Total rows: {len(df)}")
print(f"Columns: {list(df.columns)}")

# Connect to database
conn = mysql.connector.connect(**db_config)
cursor = conn.cursor()

# Clear existing data
print("\n🗑️  Clearing existing daily_metrics data...")
cursor.execute("DELETE FROM daily_metrics")
conn.commit()

# Insert new data
print("\n📥 Importing data...")
inserted = 0
errors = 0

for index, row in df.iterrows():
    try:
        # Parse date
        data_date = pd.to_datetime(row['Data Date']).strftime('%Y-%m-%d')
        forecasted_finish = pd.to_datetime(row['Forecasted Finish Date']).strftime('%Y-%m-%d')
        
        # Insert query
        query = """
        INSERT INTO daily_metrics 
        (data_date, forecasted_finish, planned_progress, actual_progress, 
         executed_works_value, pqi, hsepi, safe_man_hours, average_manpower)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
        """
        
        values = (
            data_date,
            forecasted_finish,
            float(row['Planned Progess (%)']),
            float(row['Actual Progess (%)']),
            str(int(row['Executed Work Value (SAR)'])),
            float(row['PQI - Project Quality Index (%)']),
            float(row['HSEPI - HSE Performance Index (%)']),
            str(int(row['Safe Man Hours (ITD)'])),
            str(int(row['Average Manpower']))
        )
        
        cursor.execute(query, values)
        inserted += 1
        
        if inserted % 50 == 0:
            print(f"  ✓ Imported {inserted} rows...")
            
    except Exception as e:
        errors += 1
        print(f"  ✗ Error at row {index}: {e}")

# Commit changes
conn.commit()
cursor.close()
conn.close()

print(f"\n✅ Import completed!")
print(f"   Inserted: {inserted} rows")
print(f"   Errors: {errors} rows")
