#!/usr/bin/env python3
"""
MCP (Model Context Protocol) Server for Local Dataset Access.
Provides secure, scoped access to CSV files for the agentic pipeline.

Security features:
- Path validation (only ./data/ directory allowed)
- Input sanitization
- Read-only operations (no write/delete capabilities)
"""

import json
import sys
import pandas as pd
from pathlib import Path


def send_message(msg: dict):
    """Send JSON-RPC message to stdout."""
    print(json.dumps(msg), flush=True)


def validate_path(path_str: str) -> Path:
    """Security: Ensure path is within allowed data directory."""
    allowed_base = Path("./data").resolve()
    target = Path(path_str).resolve()

    try:
        target.relative_to(allowed_base)
    except ValueError:
        raise PermissionError(f"Access denied: {path_str} is outside ./data/")

    if not target.exists():
        raise FileNotFoundError(f"Dataset not found: {path_str}")

    return target


def main():
    """Main MCP server loop using stdio transport."""

    while True:
        try:
            line = sys.stdin.readline()
            if not line:
                break

            req = json.loads(line)
            method = req.get("method", "")
            req_id = req.get("id")

            # --- Initialize ---
            if method == "initialize":
                send_message({
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": {
                        "protocolVersion": "2024-11-05",
                        "capabilities": {
                            "tools": {}
                        },
                        "serverInfo": {
                            "name": "churnshield-data-server",
                            "version": "1.0.0"
                        }
                    }
                })

            # --- List Available Tools ---
            elif method == "tools/list":
                send_message({
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": {
                        "tools": [
                            {
                                "name": "read_csv",
                                "description": "Read a CSV file and return first N rows as JSON",
                                "inputSchema": {
                                    "type": "object",
                                    "properties": {
                                        "path": {
                                            "type": "string",
                                            "description": "Relative path to CSV file within ./data/"
                                        },
                                        "rows": {
                                            "type": "integer",
                                            "default": 5,
                                            "description": "Number of rows to return"
                                        }
                                    },
                                    "required": ["path"]
                                }
                            },
                            {
                                "name": "get_summary",
                                "description": "Get summary statistics (shape, dtypes, missing values) for a CSV file",
                                "inputSchema": {
                                    "type": "object",
                                    "properties": {
                                        "path": {
                                            "type": "string",
                                            "description": "Relative path to CSV file within ./data/"
                                        }
                                    },
                                    "required": ["path"]
                                }
                            }
                        ]
                    }
                })

            # --- Call Tool ---
            elif method == "tools/call":
                params = req.get("params", {})
                tool_name = params.get("name")
                args = params.get("arguments", {})

                path_str = args.get("path", "")

                # SECURITY: Validate path before any file operation
                try:
                    valid_path = validate_path(path_str)
                except (PermissionError, FileNotFoundError) as e:
                    send_message({
                        "jsonrpc": "2.0",
                        "id": req_id,
                        "error": {
                            "code": -32000,
                            "message": str(e)
                        }
                    })
                    continue

                if tool_name == "read_csv":
                    df = pd.read_csv(valid_path)
                    rows = args.get("rows", 5)
                    result_data = df.head(rows).replace({pd.NA: None}).to_dict("records")

                    send_message({
                        "jsonrpc": "2.0",
                        "id": req_id,
                        "result": {
                            "content": [
                                {
                                    "type": "text",
                                    "text": json.dumps(result_data, default=str, indent=2)
                                }
                            ]
                        }
                    })

                elif tool_name == "get_summary":
                    df = pd.read_csv(valid_path)
                    summary = {
                        "shape": {"rows": df.shape[0], "columns": df.shape[1]},
                        "columns": list(df.columns),
                        "dtypes": {k: str(v) for k, v in df.dtypes.items()},
                        "missing_values": {k: int(v) for k, v in df.isnull().sum().to_dict().items()},
                        "memory_usage_mb": round(df.memory_usage(deep=True).sum() / 1024**2, 2)
                    }

                    send_message({
                        "jsonrpc": "2.0",
                        "id": req_id,
                        "result": {
                            "content": [
                                {
                                    "type": "text",
                                    "text": json.dumps(summary, indent=2)
                                }
                            ]
                        }
                    })

                else:
                    send_message({
                        "jsonrpc": "2.0",
                        "id": req_id,
                        "error": {
                            "code": -32601,
                            "message": f"Unknown tool: {tool_name}"
                        }
                    })

            # --- Handle Notifications (no response needed) ---
            elif method == "notifications/initialized":
                pass  # No response needed for notifications

            else:
                send_message({
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "error": {
                        "code": -32601,
                        "message": f"Method not found: {method}"
                    }
                })

        except json.JSONDecodeError:
            continue
        except Exception as e:
            send_message({
                "jsonrpc": "2.0",
                "id": req.get("id") if "req" in dir() else None,
                "error": {
                    "code": -32000,
                    "message": f"Internal error: {str(e)}"
                }
            })


if __name__ == "__main__":
    main()
