#!/bin/bash
# ChurnShield AI — Quick Setup Script

echo "🛡️  ChurnShield AI Setup"
echo "=========================="

# Check Python version
python_version=$(python3 --version 2>&1 | awk '{print $2}')
echo "✅ Python version: $python_version"

# Install dependencies
echo "📦 Installing dependencies..."
pip install -r requirements.txt

# Create directories
mkdir -p data artifacts

# Copy environment template
if [ ! -f .env ]; then
    cp .env.example .env
    echo "⚠️  Please edit .env with your GOOGLE_API_KEY"
fi

# Check for dataset
if [ ! -f "data/WA_Fn-UseC-Telco-Customer-Churn.csv" ]; then
    echo "⚠️  Dataset not found in data/"
    echo "   Download from: https://www.kaggle.com/datasets/blastchar/telco-customer-churn"
    echo "   Or run: python main.py --mode demo (no data needed)"
fi

echo ""
echo "🚀 Setup complete! Run one of:"
echo "   python main.py              # Full pipeline"
echo "   python main.py --mode demo  # Quick preview"
echo "   python main.py --mode vibe  # Interactive mode"
