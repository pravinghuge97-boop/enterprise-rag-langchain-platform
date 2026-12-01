import re
import json
from typing import List, Dict, Any

TRENDING_TOOLS = [
    {
        "id": "summarizer",
        "name": "⚡ Executive Summarizer",
        "category": "Productivity",
        "description": "Extracts high-level executive summary, key takeaways, and action items from context.",
        "prompt_instruction": "Create an executive summary of the provided context. Include: 1) Executive Summary, 2) Key Takeaways (bullet points), 3) Action Items / Next Steps."
    },
    {
        "id": "action_items",
        "name": "📋 Action Items & Task Extractor",
        "category": "Management",
        "description": "Identifies deliverables, responsibilities, deadlines, and pending tasks.",
        "prompt_instruction": "Extract all explicit and implicit action items, assignments, tasks, and deadlines from the context. Format as a markdown task table with columns: Task, Owner/Responsible, Priority, Deadline/Status."
    },
    {
        "id": "swot_analysis",
        "name": "📊 SWOT Analysis Generator",
        "category": "Strategy",
        "description": "Generates Strengths, Weaknesses, Opportunities, and Threats from documents.",
        "prompt_instruction": "Perform a strategic SWOT analysis based on the context. Present it in 4 structured sections: Strengths (Internal), Weaknesses (Internal), Opportunities (External), Threats (External)."
    },
    {
        "id": "fact_checker",
        "name": "🔍 Fact-Checker & Hallucination Auditor",
        "category": "Verification",
        "description": "Strictly audits statements, claims, and figures against the raw documents.",
        "prompt_instruction": "Act as a strict Fact-Checker. Review the context and query. Validate facts, statistics, numbers, and dates mentioned. Identify verified facts vs unverified claims."
    },
    {
        "id": "faq_generator",
        "name": "❓ FAQ & Knowledge Base Generator",
        "category": "Content",
        "description": "Automatically transforms the document content into top FAQs with answers.",
        "prompt_instruction": "Generate the top 5 to 10 most valuable FAQs (Frequently Asked Questions) and clear, concise answers derived directly from the provided document context."
    },
    {
        "id": "risk_compliance",
        "name": "⚠️ Risk & Compliance Assessor",
        "category": "Legal & Risk",
        "description": "Spots legal red flags, operational risks, data privacy concerns, and compliance gaps.",
        "prompt_instruction": "Analyze the context for potential risks, compliance gaps, legal caveats, data security concerns, or operational vulnerabilities. Rate severity: Low, Medium, High."
    },
    {
        "id": "data_table_extractor",
        "name": "📈 Data & Metrics Table Extractor",
        "category": "Data Analysis",
        "description": "Extracts raw numbers, KPIs, financial metrics, and tables into Clean Markdown / CSV format.",
        "prompt_instruction": "Extract all quantitative data, financial metrics, percentages, dates, and KPIs found in the context. Organize them into clean Markdown comparison tables."
    },
    {
        "id": "contract_analyzer",
        "name": "📜 Contract & Policy Clause Analyzer",
        "category": "Legal",
        "description": "Analyzes agreements, terms, termination clauses, liabilities, and SLAs.",
        "prompt_instruction": "Analyze the context as a Legal / Contract Specialist. Highlight governing terms, termination clauses, liabilities, commitments, SLAs, and penalties mentioned in the documents."
    },
    {
        "id": "meeting_notes_formatter",
        "name": "🎙️ Meeting Minutes & Decision Logger",
        "category": "Collaboration",
        "description": "Converts transcripts, notes, and discussions into formalized meeting minutes.",
        "prompt_instruction": "Format the context as professional Meeting Minutes (MoM). Include: 1) Agenda/Topics Discussed, 2) Key Decisions Made, 3) Open Questions, 4) Attendees & Action Items."
    },
    {
        "id": "code_architecture_reviewer",
        "name": "💻 Tech Spec & Architecture Reviewer",
        "category": "Engineering",
        "description": "Reviews technical documentation, APIs, system architecture, and code snippets.",
        "prompt_instruction": "Review the context from a Senior Software Architect perspective. Analyze system architecture, API designs, tech stack choices, scalability, and security recommendations."
    }
]

def get_available_tools() -> List[Dict[str, Any]]:
    return TRENDING_TOOLS

def apply_tool_to_prompt(tool_id: str, system_instruction: str) -> str:
    tool = next((t for t in TRENDING_TOOLS if t["id"] == tool_id), None)
    if not tool:
        return system_instruction
    return f"{system_instruction}\n\nSPECIALIZED TOOL APPLIED [{tool['name']}]:\n{tool['prompt_instruction']}"
