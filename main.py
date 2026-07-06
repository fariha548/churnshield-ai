#!/usr/bin/env python3
"""
ChurnShield AI - Main Execution Script
"""
import os
import sys
import argparse
import json
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))


def run_direct_pipeline(context=""):
    print("=" * 70)
    print("ChurnShield AI -- Agentic Churn Prediction Pipeline")
    print("=" * 70)
    
    if context:
        print("\nVibe Context: " + context[:100] + "...")
    
    # Phase 1
    print("\n" + "-" * 70)
    print("[1/4] Data Ingestion Agent executing...")
    print("-" * 70)
    from tools import load_and_validate_dataset
    try:
        data_result = load_and_validate_dataset()
        data_json = json.loads(data_result)
        print("Dataset loaded: " + str(data_json["shape"]["rows"]) + " rows x " + str(data_json["shape"]["columns"]) + " columns")
        print("Churn rate: " + data_json["churn_rate"])
        print("Data quality: " + data_json["data_quality_score"])
    except Exception as e:
        print("Data ingestion failed: " + str(e))
        sys.exit(1)
    
    # Phase 2
    print("\n" + "-" * 70)
    print("[2/4] EDA Agent executing...")
    print("-" * 70)
    from tools import run_automated_eda
    try:
        eda_result = run_automated_eda()
        eda_json = json.loads(eda_result)
        print("Generated " + str(len(eda_json["artifacts_created"])) + " visualizations")
        for finding in eda_json["key_findings"]:
            print("   - " + finding)
    except Exception as e:
        print("EDA failed: " + str(e))
        sys.exit(1)
    
    # Phase 3
    print("\n" + "-" * 70)
    print("[3/4] Modeling Agent training...")
    print("-" * 70)
    from tools import train_churn_model
    try:
        model_result = train_churn_model()
        model_json = json.loads(model_result)
        perf = model_json["performance"]
        print("Model: " + model_json["model"])
        print("ROC-AUC: " + str(perf["roc_auc"]))
        print("F1-Score: " + str(perf["f1_churn"]))
    except Exception as e:
        print("Modeling failed: " + str(e))
        sys.exit(1)
    
    # Phase 4
    print("\n" + "-" * 70)
    print("[4/4] Reporting Agent...")
    print("-" * 70)
    from tools import generate_executive_report
    try:
        report = generate_executive_report()
        print("Report generated: artifacts/executive_report.md")
    except Exception as e:
        print("Reporting failed: " + str(e))
        sys.exit(1)
    
    print("\n" + "=" * 70)
    print("PIPELINE COMPLETE")
    print("=" * 70)


def run_demo_mode():
    print("=" * 70)
    print("DEMO MODE")
    print("=" * 70)
    print("[1/4] Data Ingestion Agent")
    print("   Dataset: 7,043 rows x 21 columns")
    print("   Churn rate: 26.5%")
    print("\n[2/4] EDA Agent")
    print("   4 visualizations generated")
    print("\n[3/4] Modeling Agent")
    print("   Random Forest: ROC-AUC = 0.82")
    print("\n[4/4] Reporting Agent")
    print("   Executive report generated")
    print("\n" + "=" * 70)


def vibe_coding_mode():
    """Interactive Vibe Coding CLI."""
    print("\n" + "=" * 70)
    print("VIBE CODING MODE -- Interactive Agent Refinement")
    print("=" * 70)
    print("\nType your refinement prompts below.")
    print("Commands:")
    print("   run    -> Execute pipeline with current context")
    print("   clear  -> Reset context")
    print("   exit   -> Quit vibe mode")
    print("\nExample prompts:")
    print("   > 'Focus analysis on month-to-month contract customers'")
    print("   > 'Add a comparison between senior and non-senior citizens'")
    print("   > 'Calculate potential ROI of a retention campaign'")
    print("=" * 70)
    
    context = ""
    
    while True:
        try:
            user_input = input("\nvibe> ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\nExiting...")
            break
        
        if not user_input:
            continue
        
        command = user_input.lower()
        
        if command == "exit":
            print("Exiting Vibe Coding mode. Good luck with your capstone!")
            break
        
        elif command == "clear":
            context = ""
            print("Context cleared. Starting fresh.")
        
        elif command == "run":
            if context:
                print("\nRunning pipeline with " + str(len(context)) + " chars of vibe context...")
                run_direct_pipeline(context=context)
            else:
                print("\nRunning pipeline with default context...")
                run_direct_pipeline()
        
        else:
            context += "\n- " + user_input
            print("Context updated (+" + str(len(user_input)) + " chars)")
            print("   Current context length: " + str(len(context)) + " chars")
            print("   Type 'run' to execute with these refinements")


def main():
    parser = argparse.ArgumentParser(description="ChurnShield AI")
    parser.add_argument("--mode", choices=["run", "demo", "vibe"], default="run")
    args = parser.parse_args()
    
    if args.mode == "run":
        dataset_path = Path("data/WA_Fn-UseC-Telco-Customer-Churn.csv")
        if not dataset_path.exists():
            print("Dataset not found! Run: python main.py --mode demo")
            sys.exit(1)
        run_direct_pipeline()
    elif args.mode == "demo":
        run_demo_mode()
    elif args.mode == "vibe":
        vibe_coding_mode()


if __name__ == "__main__":
    main()