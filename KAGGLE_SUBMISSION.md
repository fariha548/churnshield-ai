# Kaggle Capstone Submission Notes

## Project: ChurnShield AI — Agentic Customer Churn Prediction
## Track: Agents for Business

### How to Reproduce This Project

1. **Environment**: Python 3.10+
2. **Install**: `pip install -r requirements.txt`
3. **Data**: Download [Telco Customer Churn](https://www.kaggle.com/datasets/blastchar/telco-customer-churn) to `data/`
4. **Run**: `python main.py` (generates all artifacts in ~2 minutes)
5. **Demo**: `python main.py --mode demo` (shows expected output without data)

### Key Concepts Demonstrated

1. **Multi-Agent Systems (ADK)**: 
   - 4 specialized LlmAgents (Data, EDA, Modeling, Reporting)
   - 1 SequentialAgent coordinator (root_agent)
   - File: `agents.py`

2. **MCP Servers**:
   - Custom stdio server with 2 tools (read_csv, get_summary)
   - Path validation and read-only access
   - File: `mcp_server.py`

3. **Agent Skills**:
   - 4 custom @tool functions with structured JSON I/O
   - Automated EDA, model training, report generation
   - File: `tools.py`

4. **Security Features**:
   - Environment variable isolation (.env)
   - Directory traversal prevention (security.py)
   - Agent-scoped tool permissions (agents.py)
   - PII redaction in outputs (security.py)
   - File: `security.py`

### Business Impact

- **Problem**: Telecom churn costs ~$125/customer in replacement costs
- **Dataset**: 7,043 customers, 26.5% churn rate
- **Model**: Random Forest, ROC-AUC = 0.82
- **ROI**: 5% churn reduction = $105K annual savings
- **Key Insight**: Month-to-month contracts drive 50%+ churn rate

### Artifacts Generated

- 6 visualization PNGs (distribution, correlation, feature importance, etc.)
- 1 executive report (markdown, business-ready)
- All saved to `artifacts/` directory

### Team

- Individual submission (or team of up to 4)
- This is the only submission for this participant/team

### Video Demo

[Optional: Link to 2-3 minute Loom/YouTube walkthrough]

---

Submitted for: Google AI Agents Intensive Vibe Coding Capstone  
Deadline: July 6, 2026
