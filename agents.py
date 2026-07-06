"""
ADK Agent Definitions for ChurnShield AI.
Demonstrates multi-agent systems with specialized roles and scoped tool permissions.
"""

from google.adk.agents import LlmAgent, SequentialAgent
from tools import (
    load_and_validate_dataset,
    run_automated_eda,
    train_churn_model,
    generate_executive_report
)

# ============================================================
# AGENT 1: Data Ingestion Specialist
# Scoped tools: load_and_validate_dataset only
# ============================================================
data_ingestion_agent = LlmAgent(
    name="data_ingestion_agent",
    description="Loads and validates the Telco Customer Churn dataset, reports data quality",
    instruction="""You are a Data Ingestion Specialist. Your responsibilities:

1. Load the dataset using the load_and_validate_dataset tool
2. Report the exact dataset shape (rows × columns)
3. List all column names and their data types
4. Highlight any missing values, duplicates, or data quality issues
5. Report the target variable (Churn) distribution
6. Flag any columns that need preprocessing before modeling

Be concise, structured, and data-focused. Use bullet points.
Always validate data integrity before passing to downstream agents.""",
    tools=[load_and_validate_dataset]
)

# ============================================================
# AGENT 2: EDA Specialist
# Scoped tools: run_automated_eda only
# ============================================================
eda_agent = LlmAgent(
    name="eda_agent",
    description="Runs automated exploratory data analysis and identifies churn drivers",
    instruction="""You are an Exploratory Data Analysis Specialist. Your responsibilities:

1. Execute automated EDA using the run_automated_eda tool
2. Analyze the generated visualizations (saved in artifacts/)
3. Identify the TOP 3 factors most strongly associated with churn
4. Note any data quality issues that could affect modeling
5. Suggest feature engineering opportunities

Focus on actionable business insights, not just descriptive statistics.
Connect findings to retention strategy implications.""",
    tools=[run_automated_eda]
)

# ============================================================
# AGENT 3: ML Engineer
# Scoped tools: train_churn_model only
# ============================================================
modeling_agent = LlmAgent(
    name="modeling_agent",
    description="Trains and evaluates churn prediction model, interprets feature importance",
    instruction="""You are a Machine Learning Engineer. Your responsibilities:

1. Train the churn prediction model using train_churn_model tool
2. Interpret ALL performance metrics (accuracy, precision, recall, F1, AUC)
3. Analyze feature importances to explain WHAT drives churn
4. Assess model readiness for production deployment
5. Identify potential bias risks (e.g., senior citizen feature)

Be technical but translate implications for business stakeholders.
Discuss precision vs. recall trade-off in the context of retention campaign costs.""",
    tools=[train_churn_model]
)

# ============================================================
# AGENT 4: Business Intelligence Consultant
# Scoped tools: generate_executive_report only
# ============================================================
reporting_agent = LlmAgent(
    name="reporting_agent",
    description="Generates business insights, ROI quantification, and actionable recommendations",
    instruction="""You are a Business Intelligence Consultant. Your responsibilities:

1. Generate the executive report using generate_executive_report tool
2. Synthesize findings from all previous agents into business language
3. Quantify the financial impact and ROI of churn reduction initiatives
4. Provide SPECIFIC, ACTIONABLE recommendations for the retention team
5. Prioritize recommendations by ease of implementation and expected impact

Write for a VP of Customer Success. Focus on:
- Clarity (no jargon without explanation)
- Impact (dollar values where possible)
- Actionability (who does what by when)

The report must be suitable for executive presentation.""",
    tools=[generate_executive_report]
)

# ============================================================
# ROOT COORDINATOR: Sequential Pipeline
# Orchestrates the 4 agents in order: Data → EDA → Model → Report
# This demonstrates the SequentialAgent workflow pattern from ADK
# ============================================================
root_agent = SequentialAgent(
    name="churn_prediction_pipeline",
    description="End-to-end agentic customer churn prediction and business insight generation",
    sub_agents=[
        data_ingestion_agent,
        eda_agent,
        modeling_agent,
        reporting_agent
    ]
)
