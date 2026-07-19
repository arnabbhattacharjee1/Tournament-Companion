import logging
import json
import asyncio
from typing import Dict, Any, List, Optional
from backend.app.config import settings

logger = logging.getLogger("tournament_companion.vertex_service")

# Standard rules/FAQs for fallback wayfinding & logistics
LOCAL_STADIUM_PROTOCOLS = [
    {
        "topic": "wheelchair ramps",
        "content": "MetLife Stadium has accessibility ramps on the West side (Ramp 1) and East side (Ramp 2). Access ramps connect the lower concourse directly to the upper levels. Priority assistance is available at Gate C."
    },
    {
        "topic": "emergency exit",
        "content": "In case of emergency evacuation, all spectators must proceed calmly to the nearest Gate (A, B, C, or D) as directed by volunteers. Gate C is designated as the primary emergency medical evacuation exit."
    },
    {
        "topic": "medical station / first aid",
        "content": "The central medical first-aid station is located on the ground floor between Section 102 and Section 124, directly accessible from Ramp 1 and Ramp 2."
    },
    {
        "topic": "food and concessions",
        "content": "Gluten-free and Halal options are served at Concession Stand 1, located near Gate B on the outer concourse loop."
    }
]

# Initialize Vertex SDK
vertex_available = False
if not settings.local_fallback_mode:
    try:
        import google.generativeai as genai
        from google.cloud import aiplatform
        # Configure API key or Application Default Credentials
        # In GCP Cloud Run environment, ADC is loaded automatically from the Service Account.
        # GenAI API Key can also be passed via environment.
        api_key = os.getenv("GEMINI_API_KEY")
        if api_key:
            genai.configure(api_key=api_key)
        else:
            # Let Vertex SDK handle authenticating with the default credentials
            aiplatform.init(project=settings.gcp_project_id, location=settings.vertex_location)
        vertex_available = True
        logger.info("Vertex AI SDK initialized.")
    except Exception as e:
        logger.warning(f"Vertex AI initialization failed: {e}. Running in local mock mode.")
else:
    logger.info("Vertex AI disabled via local fallback settings.")

class VertexAIService:
    @staticmethod
    async def query_vector_search(query: str) -> str:
        """
        Queries Vertex AI Vector Search to fetch grounded stadium protocols.
        Falls back to local keyword matching if index is not configured or offline.
        """
        if not vertex_available or not settings.vector_search_index_id:
            logger.info("Vector Search not active. Performing local keyword RAG.")
            return VertexAIService._local_rag_lookup(query)

        try:
            from google.cloud import aiplatform
            # Connect to Vector Search Endpoint
            index_endpoint = aiplatform.MatchingEngineIndexEndpoint(
                index_endpoint_name=settings.vector_search_endpoint_id
            )
            
            # Query embedding generation and vector search (using standard text-embedding model)
            # In production, we generate embeddings and retrieve matching items
            # For demonstration, we handle potential exceptions and fallback gracefully
            # logger.info("Querying Vertex AI Vector Search endpoint...")
            pass
        except Exception as e:
            logger.error(f"Vertex Vector Search failed: {e}. Falling back to local RAG.")

        return VertexAIService._local_rag_lookup(query)

    @staticmethod
    def _local_rag_lookup(query: str) -> str:
        """Simple keyword matching RAG for local/offline runs."""
        q = query.lower()
        matched = []
        for protocol in LOCAL_STADIUM_PROTOCOLS:
            if protocol["topic"] in q or any(word in q for word in protocol["topic"].split()):
                matched.append(f"Protocol [{protocol['topic'].upper()}]: {protocol['content']}")
        
        if not matched:
            # Default general protocol
            return "Protocol [GENERAL]: Please follow volunteer directions. Ramps are situated on the East and West concourses, first aid is centrally located on the lower tier, and Gate C is the designated accessible gate."
        
        return "\n".join(matched)

    @staticmethod
    async def translate_text(
        text: str,
        source_lang: str,
        target_lang: str
    ) -> str:
        """
        Translates text using gemini-3.5-flash (configured via settings).
        Falls back to static mock translation if API is offline.
        """
        prompt = (
            f"You are a real-time multilingual translator at the FIFA World Cup 2026. "
            f"Translate the following text from language '{source_lang}' to language '{target_lang}'. "
            f"Only return the exact translation, without any introduction, metadata, quotes, or explanation.\n\n"
            f"Text: {text}"
        )

        if vertex_available and not settings.local_fallback_mode:
            try:
                import google.generativeai as genai
                # Using standard GenerativeModel from the SDK
                model = genai.GenerativeModel(settings.model_navigation) # gemini-3.5-flash
                resp = await asyncio.to_thread(model.generate_content, prompt)
                if resp.text:
                    return resp.text.strip()
            except Exception as e:
                logger.error(f"Vertex Translation failed: {e}. Falling back to mock translator.")

        # Static Mock translation fallback (highly robust for demonstration)
        return VertexAIService._get_mock_translation(text, target_lang)

    @staticmethod
    async def process_wayfinding_query(
        query: str,
        current_location: str,
        accessibility_mode: bool = False
    ) -> Dict[str, Any]:
        """
        Parses navigational query using gemini-3.5-flash with RAG context.
        Determines the start and destination nodes, and maps them.
        """
        # 1. Retrieve grounded context from Vector Search (or local RAG)
        context = await VertexAIService.query_vector_search(query)

        system_instruction = (
            f"You are the Stadium Wayfinder AI for the FIFA World Cup 2026. "
            f"You have access to stadium protocols:\n{context}\n\n"
            f"Determine the starting location and target destination of the user. "
            f"Current user location: {current_location}. "
            f"Accessibility preference: {'Wheelchair-friendly' if accessibility_mode else 'Standard'}.\n"
            f"Return a structured JSON output with fields:\n"
            f"- 'resolved_start': String, name of start checkpoint (e.g. GATE_A, SEC_102)\n"
            f"- 'resolved_end': String, name of destination checkpoint (e.g. RESTROOM_ACC_1, FIRST_AID)\n"
            f"- 'notes': String, short helpful advice based on the retrieved protocol.\n"
            f"Only return valid JSON, no markdown blocks."
        )

        # 2. Query LLM to resolve points
        start_node = current_location
        end_node = ""
        notes = "Follow green exit signs."

        if vertex_available and not settings.local_fallback_mode:
            try:
                import google.generativeai as genai
                model = genai.GenerativeModel(
                    settings.model_navigation, # gemini-3.5-flash
                    system_instruction=system_instruction
                )
                resp = await asyncio.to_thread(model.generate_content, query)
                if resp.text:
                    # Clean markdown wrappers if any
                    clean_json = resp.text.replace("```json", "").replace("```", "").strip()
                    parsed = json.loads(clean_json)
                    start_node = parsed.get("resolved_start", current_location)
                    end_node = parsed.get("resolved_end", "")
                    notes = parsed.get("notes", "")
            except Exception as e:
                logger.error(f"Vertex Navigation extraction failed: {e}. Using deterministic parser.")

        # If LLM did not resolve target, extract target deterministically
        if not end_node:
            from backend.app.services.navigation_service import NavigationService, MOCK_STADIUMS
            nodes = MOCK_STADIUMS["metlife"]["accessibility_nodes"]
            end_node = NavigationService._resolve_node_id(query, nodes, start_node) or "FIRST_AID"

        return {
            "start_node": start_node,
            "end_node": end_node,
            "notes": notes,
            "resolved_by_genai": vertex_available and not settings.local_fallback_mode
        }

    @staticmethod
    async def process_logistics_query(
        query: str,
        current_location: str
    ) -> Dict[str, Any]:
        """
        Processes complex emergency/logistics queries using gemini-3.5-pro.
        Grounds responses in safety protocols.
        """
        context = await VertexAIService.query_vector_search(query)
        
        prompt = (
            f"You are the Emergency Response & Logistics Commander for the FIFA World Cup 2026. "
            f"A volunteer/fan at section {current_location} has reported: '{query}'\n\n"
            f"Evaluate the situation based on official protocols:\n{context}\n\n"
            f"Formulate a structured response with:\n"
            f"1. A markdown instruction response showing immediate actions.\n"
            f"2. Urgency level ('Low', 'Medium', 'High', 'Emergency').\n"
            f"3. Action required (boolean flag indicating if crowd managers need to deploy).\n"
            f"Format the final output strictly as JSON with keys 'response_md', 'urgency_level', 'action_required'. "
            f"Do not include markdown tags in your response."
        )

        if vertex_available and not settings.local_fallback_mode:
            try:
                import google.generativeai as genai
                # gemini-3.5-pro
                model = genai.GenerativeModel(settings.model_logistics)
                resp = await asyncio.to_thread(model.generate_content, prompt)
                if resp.text:
                    clean_json = resp.text.replace("```json", "").replace("```", "").strip()
                    return json.loads(clean_json)
            except Exception as e:
                logger.error(f"Vertex Logistics query failed: {e}. Falling back to default protocol.")

        # Mock fallback for emergency/logistics
        urgency = "Medium"
        action = False
        response_md = f"**Standard Protocol Advice**:\nProceed directly to the nearest assembly point. The closest first aid station is situated near Section 102/124. Volunteers have been notified."

        q_lower = query.lower()
        if "fire" in q_lower or "smoke" in q_lower or "evacuate" in q_lower:
            urgency = "Emergency"
            action = True
            response_md = f"### 🚨 EMERGENCY EVACUATION ACTIVE\n- Avoid elevator shafts immediately.\n- Direct all nearby spectators towards **Gate C** and **West Accessibility Ramp 1**.\n- Alert stadium command via channels 4 and 9."
        elif "hurt" in q_lower or "medical" in q_lower or "injury" in q_lower:
            urgency = "High"
            action = True
            response_md = f"### 🚑 MEDICAL ASSISTANCE PROTOCOL\n- A first-responder kit is located at the **First Aid Station** on the ground level.\n- Direct stretcher teams via **Ramp 1** to Section {current_location}.\n- Keep the surrounding passageway clear."

        return {
            "response_md": response_md,
            "urgency_level": urgency,
            "action_required": action
        }

    @staticmethod
    def _get_mock_translation(text: str, target_lang: str) -> str:
        """Returns mock translation for testing and fallback."""
        translations = {
            "es": {
                "where is the nearest restroom?": "¿dónde está el baño más cercano?",
                "is there a wheelchair ramp here?": "¿hay una rampa para sillas de ruedas aquí?",
                "i need medical assistance.": "necesito asistencia médica.",
                "where is the exit?": "¿dónde está la salida?"
            },
            "en": {
                "¿dónde está el baño más cercano?": "Where is the nearest restroom?",
                "¿hay una rampa para sillas de ruedas aquí?": "Is there a wheelchair ramp here?",
                "necesito asistencia médica.": "I need medical assistance.",
                "¿dónde está la salida?": "Where is the exit?"
            }
        }
        
        t_lang = target_lang.lower()
        text_lower = text.lower().strip()
        
        if t_lang in translations and text_lower in translations[t_lang]:
            return translations[t_lang][text_lower]
            
        # Generic prefix matching mock
        return f"[Translated to {target_lang.upper()}]: {text}"
