import { KnowledgeDocument } from './types';

export const DEFAULT_REFERENCE_DATE = '2026-12-05';

export const INITIAL_CORPUS: KnowledgeDocument[] = [
  {
    id: 'doc-01',
    note_path: 'vault/climate/carbon-budget-2026.md',
    block_anchor: 'sec-carbon-trajectory',
    page_number: 4,
    title: 'Global Carbon Budget & Atmospheric Trajectory Synthesis',
    excerpt:
      'Remaining 1.5C carbon budget narrows under accelerating industrial output; grid-scale storage and industrial heat pumps remain the fastest near-term abatement levers for carbon emissions.',
    body:
      'Synthesis of 2025-2026 atmospheric monitoring datasets tracking global_warming, climate_crisis mitigation, and carbon_emissions across heavy industry. Direct air capture stays cost-constrained while utility battery deployments cut peak gas peaker dispatch by 34% across Western interconnects.',
    source: 'my_notes',
    tags: ['climate_crisis', 'carbon_emissions', 'global_warming', 'energy_policy'],
    last_modified: '2026-11-18',
    url: 'https://deus.local/vault/climate/carbon-budget-2026.md#sec-carbon-trajectory',
    http_status: 200,
  },
  {
    id: 'doc-02',
    note_path: 'vault/architecture/deus-mcp-search-spec.md',
    block_anchor: 'sec-bluedot-pipeline',
    page_number: 2,
    title: 'Deus Search MCP Server & Six-Agent Bluedot Pipeline Blueprint',
    excerpt:
      'Architecture specification for deus-search-mcp combining Query-Parser synonym expansion, hybrid BM25 semantic search, composite Result-Ranker weighting, Source-Validator Wayback fallback, and Cite-Generator.',
    body:
      'Details the six-stage Bluedot agent architecture: UI-Agent, Query-Parser, Search-Agent, Result-Ranker (40% BM25, 30% tag bonus, 20% recency, 10% source authority), Source-Validator, and Cite-Generator for deterministic knowledge vault retrieval.',
    source: 'my_notes',
    tags: ['mcp', 'bluedot_agents', 'semantic_search', 'knowledge_vault'],
    last_modified: '2026-12-01',
    url: 'https://deus.local/vault/architecture/deus-mcp-search-spec.md#sec-bluedot-pipeline',
    http_status: 200,
  },
  {
    id: 'doc-03',
    note_path: 'gov/noaa/extreme-weather-annual-2025.pdf',
    block_anchor: 'p-19-hydrology',
    page_number: 19,
    title: 'NOAA 2025 Extreme Weather & Ocean Heat Anomaly Assessment',
    excerpt:
      'North Atlantic sea-surface temperatures exceeded 20-year baselines across nine consecutive months in 2025, driving unprecedented coastal precipitation and extreme weather volatility.',
    body:
      'Federal climate assessment examining extreme_weather attribution, marine heatwaves, and climate change impacts on municipal flood infrastructure during the 2025 calendar year. Recommends updated 100-year floodplain engineering codes.',
    source: 'government',
    tags: ['extreme_weather', 'global_warming', 'climate_crisis', 'federal_directive'],
    last_modified: '2025-11-22',
    url: 'https://noaa.gov/reports/2025/extreme-weather-annual-assessment',
    http_status: 200,
  },
  {
    id: 'doc-04',
    note_path: 'news/ft/grid-storage-breakthrough-2026.md',
    block_anchor: 'sec-sodium-ion',
    page_number: 1,
    title: 'Utility-Scale Sodium-Ion Storage Enters Commercial Grid Dispatch',
    excerpt:
      'European and East Asian transmission operators commissioned 14 GWh of sodium-ion storage in late 2026, lowering peak evening curtailment and stabilizing renewable power grids.',
    body:
      'Reporting on commercial grid_resilience milestones as sodium-ion and iron-air batteries reduce reliance on lithium supply chains. Grid operators highlight rapid decarbonization gains and reduced carbon_emissions during winter demand spikes.',
    source: 'news',
    tags: ['renewable_storage', 'grid_resilience', 'carbon_emissions', 'decarbonization'],
    last_modified: '2026-10-29',
    url: 'https://news.example.org/energy/sodium-ion-grid-dispatch-2026',
    http_status: 200,
  },
  {
    id: 'doc-05',
    note_path: 'gov/epa/methane-telemetry-rule-2025.pdf',
    block_anchor: 'sec-4-satellite',
    page_number: 12,
    title: 'EPA Satellite Methane Verification & Emissions Compliance Rule',
    excerpt:
      'Establishes continuous satellite spectroscopy verification thresholds for upstream oil and gas basins, mandating leak remediation within 15 days of verified super-emitter detection.',
    body:
      'Regulatory standard published in 2025 targeting fugitive carbon_emissions and methane plumes as part of national climate_crisis abatement policy. Integrates orbital remote sensing with state compliance registries.',
    source: 'government',
    tags: ['carbon_emissions', 'regulation', 'climate_crisis', 'compliance_framework'],
    last_modified: '2025-07-14',
    url: 'https://epa.gov/rules/2025/methane-telemetry-verification',
    http_status: 404,
    wayback_url: 'https://web.archive.org/web/20250901120000/https://epa.gov/rules/2025/methane-telemetry-verification',
  },
  {
    id: 'doc-06',
    note_path: 'vault/ai/local-rag-bm25-hybrid-notes.md',
    block_anchor: 'sec-rrf-weights',
    page_number: 7,
    title: 'Hybrid BM25 & Dense Retrieval Evaluation in Air-Gapped Vaults',
    excerpt:
      'Combining lexical BM25 scores with query expansion variants improves recall@20 by 28% on technical vault notes without requiring cloud embedding APIs.',
    body:
      'Personal benchmark comparing pure cosine vector search against hybrid semantic_search using local Llama 3 8B query expansion and BM25 lexical matching. Adding source authority weighting prevents noisy social threads from outranking primary notes.',
    source: 'my_notes',
    tags: ['semantic_search', 'knowledge_vault', 'agent_architecture', 'llm_governance'],
    last_modified: '2026-10-12',
    url: 'https://deus.local/vault/ai/local-rag-bm25-hybrid-notes.md#sec-rrf-weights',
    http_status: 200,
  },
  {
    id: 'doc-07',
    note_path: 'news/reuters/eu-ai-act-audit-2025.md',
    block_anchor: 'sec-foundation-audits',
    page_number: 3,
    title: 'EU AI Office Completes First Wave of Foundation Model Audits',
    excerpt:
      'Compliance evaluations across general-purpose AI providers emphasize red-team reproducibility, training corpus provenance, and transparent incident reporting timelines.',
    body:
      'Coverage of 2025 enforcement milestones under European llm_governance and foundation_models rules. Enterprise deployers must maintain auditable citation logs for automated retrieval systems.',
    source: 'news',
    tags: ['llm_governance', 'foundation_models', 'regulation', 'compliance_framework'],
    last_modified: '2025-09-30',
    url: 'https://reuters.example.org/tech/eu-ai-act-first-wave-audits-2025',
    http_status: 200,
  },
  {
    id: 'doc-08',
    note_path: 'social/research/climate-models-thread-2025.md',
    block_anchor: 'post-4',
    page_number: 1,
    title: 'Atmospheric Physicists Thread on Aerosol Termination Shock',
    excerpt:
      'Marine shipping sulfur cuts lowered reflective cloud cover faster than baseline CMIP6 projections, partially explaining the 2024-2025 ocean warming step-change.',
    body:
      'Peer-annotated social research thread breaking down radiative forcing, global_warming acceleration, and extreme_weather feedback loops observed in 2025 satellite radiometry.',
    source: 'social_media',
    tags: ['global_warming', 'extreme_weather', 'climate_crisis'],
    last_modified: '2025-06-19',
    url: 'https://social.research.example/threads/aerosol-termination-2025',
    http_status: 200,
  },
  {
    id: 'doc-09',
    note_path: 'gov/nist/post-quantum-migration-guide-2026.pdf',
    block_anchor: 'sec-ml-kem-rollout',
    page_number: 28,
    title: 'NIST Post-Quantum Cryptography Enterprise Migration Playbook',
    excerpt:
      'Prioritizes hybrid ML-KEM key encapsulation for long-lived government archives and financial clearing networks to counter harvest-now-decrypt-later adversaries.',
    body:
      'Official NIST engineering guidance detailing lattice_cryptography transition schedules, TLS 1.3 handshake overhead benchmarks, and federal_directive deadlines for post_quantum readiness.',
    source: 'government',
    tags: ['post_quantum', 'lattice_cryptography', 'nist_pqc', 'federal_directive'],
    last_modified: '2026-09-24',
    url: 'https://csrc.nist.gov/pubs/sp/800/227/pqc-migration-2026',
    http_status: 200,
  },
  {
    id: 'doc-10',
    note_path: 'vault/security/pqc-vault-encryption-audit.md',
    block_anchor: 'sec-key-rotation',
    page_number: 3,
    title: 'Air-Gapped Knowledge Vault Post-Quantum Key Rotation Plan',
    excerpt:
      'Migrating local SQLite index encryption and backup snapshots to X25519+ML-KEM-768 hybrid envelopes ensures multi-decade confidentiality for archived research notes.',
    body:
      'Internal engineering note covering post_quantum key wrapping, hardware security module backing, and zero-trust MCP client authentication tokens for local knowledge_vault deployments.',
    source: 'my_notes',
    tags: ['post_quantum', 'knowledge_vault', 'mcp', 'lattice_cryptography'],
    last_modified: '2026-11-05',
    url: 'https://deus.local/vault/security/pqc-vault-encryption-audit.md#sec-key-rotation',
    http_status: 200,
  },
  {
    id: 'doc-11',
    note_path: 'news/nature/geothermal-enhanced-baseload-2026.md',
    block_anchor: 'sec-fervo-drilling',
    page_number: 2,
    title: 'Enhanced Geothermal Systems Achieve Sub-50 Dollar MWh Baseload',
    excerpt:
      'Horizontal directional drilling borrowed from shale extraction slashes well completion times by 60%, making 24/7 carbon-free geothermal viable across Western grids.',
    body:
      'Science journalism report highlighting next-generation closed-loop geothermal plants supplying firm clean power alongside solar_capacity and renewable_storage to accelerate decarbonization.',
    source: 'news',
    tags: ['decarbonization', 'grid_resilience', 'energy_policy', 'climate_crisis'],
    last_modified: '2026-11-11',
    url: 'https://nature.example.org/articles/enhanced-geothermal-baseload-2026',
    http_status: 200,
  },
  {
    id: 'doc-12',
    note_path: 'gov/doe/grid-interconnection-queue-2025.pdf',
    block_anchor: 'p-42-transmission',
    page_number: 42,
    title: 'DOE Transmission Interconnection Queue Reform Progress Report',
    excerpt:
      'Cluster study reforms reduced median solar and storage interconnection review times from 58 months to 31 months across ISO footprints during 2025.',
    body:
      'Department of Energy analysis of grid_resilience bottlenecks, high-voltage DC corridor permitting, and solar_capacity integration rates needed to meet 2030 carbon_emissions targets.',
    source: 'government',
    tags: ['grid_resilience', 'solar_capacity', 'energy_policy', 'carbon_emissions'],
    last_modified: '2025-10-08',
    url: 'https://energy.gov/oe/reports/2025/interconnection-queue-reform',
    http_status: 200,
  },
  {
    id: 'doc-13',
    note_path: 'vault/chips/euv-lithography-supply-map.md',
    block_anchor: 'sec-high-na',
    page_number: 6,
    title: 'High-NA EUV Lithography Supply Chain Chokepoints 2025-2028',
    excerpt:
      'Maps optical mirror fabrication, photoresist purity constraints, and advanced CoWoS packaging capacity across Taiwan, Netherlands, Japan, and Arizona fabs.',
    body:
      'Research dossier on semiconductor chip_supply resilience, High-NA lithography tool delivery schedules, and foundry_capacity utilization for sub-2nm AI accelerator silicon.',
    source: 'my_notes',
    tags: ['chip_supply', 'lithography', 'foundry_capacity'],
    last_modified: '2026-08-19',
    url: 'https://deus.local/vault/chips/euv-lithography-supply-map.md#sec-high-na',
    http_status: 200,
  },
  {
    id: 'doc-14',
    note_path: 'news/mittr/mcp-interoperability-ecosystem-2026.md',
    block_anchor: 'sec-tool-schemas',
    page_number: 5,
    title: 'Model Context Protocol Standardizes Local Agent Tooling',
    excerpt:
      'Open JSON-RPC tool contracts replace brittle custom plugins, allowing desktop knowledge vaults and enterprise search indexes to interoperate across agent runtimes.',
    body:
      'Feature exploring model_context_protocol adoption among privacy-focused researchers running local semantic_search servers and modular agent_architecture pipelines.',
    source: 'news',
    tags: ['mcp', 'model_context_protocol', 'agent_architecture', 'semantic_search'],
    last_modified: '2026-11-28',
    url: 'https://techreview.example.org/2026/mcp-local-agent-tooling',
    http_status: 200,
  },
  {
    id: 'doc-15',
    note_path: 'social/infra/sqlite-fts5-benchmarks-2026.md',
    block_anchor: 'post-11',
    page_number: 1,
    title: 'Engineering Thread: Sub-15ms BM25 Query Caching in SQLite FTS5',
    excerpt:
      'Using WAL mode with memory-mapped FTS5 inverted indexes handles 250k Markdown notes under 180MB RAM with sub-15ms p95 search latency.',
    body:
      'Systems engineering breakdown comparing SQLite FTS5 BM25 ranking against dedicated vector databases for personal knowledge_vault search and query caching.',
    source: 'social_media',
    tags: ['semantic_search', 'knowledge_vault', 'mcp'],
    last_modified: '2026-11-14',
    url: 'https://social.infra.example/threads/sqlite-fts5-bm25-cache',
    http_status: 404,
    wayback_url: 'https://web.archive.org/web/20261120084500/https://social.infra.example/threads/sqlite-fts5-bm25-cache',
  },
  {
    id: 'doc-16',
    note_path: 'gov/eu/cbam-steel-cement-phase-in-2026.pdf',
    block_anchor: 'sec-tariff-calc',
    page_number: 15,
    title: 'European Commission Carbon Border Adjustment Implementation Review',
    excerpt:
      'Definitive CBAM certificates take full effect in 2026 for imported steel, aluminum, cement, and fertilizers, incentivizing verified low-carbon smelting worldwide.',
    body:
      'Official European policy review assessing carbon_emissions border pricing, verified lifecycle accounting, and industrial decarbonization compliance across trading partners.',
    source: 'government',
    tags: ['carbon_emissions', 'regulation', 'decarbonization', 'compliance_framework'],
    last_modified: '2026-04-17',
    url: 'https://ec.europa.eu/taxation/cbam-implementation-review-2026',
    http_status: 200,
  },
  {
    id: 'doc-17',
    note_path: 'vault/climate/urban-heat-island-interventions.md',
    block_anchor: 'sec-cool-corridors',
    page_number: 9,
    title: 'Urban Heat Island Mitigation & Tree Canopy Cooling Field Notes',
    excerpt:
      'High-albedo pavements combined with contiguous native canopy corridors lowered peak afternoon street-level temperatures by 4.2C in Mediterranean pilot districts.',
    body:
      'Field observations from 2025 municipal adaptation projects addressing extreme_weather heatwaves and climate change resilience in dense urban neighborhoods.',
    source: 'my_notes',
    tags: ['extreme_weather', 'climate_crisis', 'urban_transit'],
    last_modified: '2025-08-27',
    url: 'https://deus.local/vault/climate/urban-heat-island-interventions.md#sec-cool-corridors',
    http_status: 200,
  },
  {
    id: 'doc-18',
    note_path: 'news/bloomberg/foundry-capex-arizona-2025.md',
    block_anchor: 'sec-yield-ramp',
    page_number: 2,
    title: 'Leading-Edge Foundry Yield Ramp Accelerates in North America',
    excerpt:
      '4nm wafer yields reached parity with flagship Asian fabs in Q4 2025, easing server CPU and edge AI supply bottlenecks for cloud infrastructure operators.',
    body:
      'Industry reporting on chip_supply diversification, lithography equipment commissioning, and domestic foundry_capacity investments during 2025.',
    source: 'news',
    tags: ['chip_supply', 'foundry_capacity', 'lithography'],
    last_modified: '2025-12-03',
    url: 'https://news.example.org/tech/foundry-yield-ramp-2025',
    http_status: 200,
  },
  {
    id: 'doc-19',
    note_path: 'vault/governance/citation-provenance-standards.md',
    block_anchor: 'sec-block-anchors',
    page_number: 5,
    title: 'Deterministic Block-Anchor Citations for Research Workflows',
    excerpt:
      'Every claim synthesized by a search pipeline must carry an immutable vault path, block anchor, source authority tier, and Wayback snapshot fallback when external links rot.',
    body:
      'Design rationale for the Cite-Generator and Source-Validator agents inside the Deus knowledge_vault. Eliminates hallucinated citations and preserves long-term verifiability.',
    source: 'my_notes',
    tags: ['knowledge_vault', 'bluedot_agents', 'mcp', 'llm_governance'],
    last_modified: '2026-11-26',
    url: 'https://deus.local/vault/governance/citation-provenance-standards.md#sec-block-anchors',
    http_status: 200,
  },
  {
    id: 'doc-20',
    note_path: 'gov/who/biosecurity-nucleic-acid-screening-2025.pdf',
    block_anchor: 'sec-2-synthesis',
    page_number: 11,
    title: 'WHO International Framework for Nucleic Acid Synthesis Screening',
    excerpt:
      'Establishes baseline cryptographic customer verification and sequence-screening standards for benchtop and commercial DNA synthesis providers.',
    body:
      'Global biosecurity guidance issued in 2025 aligning public-health compliance_framework protocols with automated AI-assisted biological design safeguards.',
    source: 'government',
    tags: ['biosecurity', 'compliance_framework', 'regulation'],
    last_modified: '2025-05-14',
    url: 'https://who.int/publications/2025/nucleic-acid-screening-framework',
    http_status: 200,
  },
  {
    id: 'doc-21',
    note_path: 'social/energy/solar-curtailment-california-2026.md',
    block_anchor: 'post-7',
    page_number: 1,
    title: 'CAISO Dispatch Data Thread: Spring 2026 Battery Evening Ramp',
    excerpt:
      'Four-hour LFP battery fleets supplied over 29% of California evening peak demand in May 2026, absorbing midday solar curtailment at scale.',
    body:
      'Real-time grid telemetry thread documenting solar_capacity growth, renewable_storage arbitrage, and rapid grid_resilience improvements across Western power markets.',
    source: 'social_media',
    tags: ['solar_capacity', 'renewable_storage', 'grid_resilience', 'decarbonization'],
    last_modified: '2026-06-04',
    url: 'https://social.energy.example/threads/caiso-battery-ramp-2026',
    http_status: 200,
  },
  {
    id: 'doc-22',
    note_path: 'vault/transit/regional-rail-electrification-notes.md',
    block_anchor: 'sec-catenary-costs',
    page_number: 8,
    title: 'Modular Overhead Catenary & Battery-Electric Regional Rail Costs',
    excerpt:
      'Discontinuous electrification with battery-equipped EMUs cuts capital expenditure by 41% on legacy suburban commuter corridors while eliminating diesel particulate emissions.',
    body:
      'Comparative infrastructure analysis examining urban_transit decarbonization, carbon_emissions reductions, and right-of-way civil engineering constraints.',
    source: 'my_notes',
    tags: ['urban_transit', 'decarbonization', 'carbon_emissions'],
    last_modified: '2026-07-22',
    url: 'https://deus.local/vault/transit/regional-rail-electrification-notes.md#sec-catenary-costs',
    http_status: 200,
  },
  {
    id: 'doc-23',
    note_path: 'news/economist/sovereign-compute-clusters-2026.md',
    block_anchor: 'sec-power-contracts',
    page_number: 4,
    title: 'Sovereign Compute Clusters Race to Secure Co-Located Clean Power',
    excerpt:
      'National research supercomputers in Europe and Asia increasingly pair GPU clusters with dedicated nuclear and geothermal power purchase agreements to stabilize grid loads.',
    body:
      'Analysis of foundation_models compute demand, chip_supply allocation, and energy_policy planning for multi-hundred-megawatt AI data centers.',
    source: 'news',
    tags: ['foundation_models', 'energy_policy', 'chip_supply', 'grid_resilience'],
    last_modified: '2026-10-03',
    url: 'https://news.example.org/economics/sovereign-compute-power-2026',
    http_status: 200,
  },
  {
    id: 'doc-24',
    note_path: 'gov/us-commerce/export-controls-lithography-2025.pdf',
    block_anchor: 'sec-annex-b',
    page_number: 31,
    title: 'Commerce Bureau Updated Semiconductor Equipment Export Schedules',
    excerpt:
      'Refines multilateral licensing parameters for high-bandwidth memory stacks, metrology tools, and immersion DUV lithography subsystems.',
    body:
      'Federal policy bulletin detailing chip_supply trade compliance_framework requirements and lithography hardware thresholds updated in early 2025.',
    source: 'government',
    tags: ['chip_supply', 'lithography', 'regulation', 'federal_directive'],
    last_modified: '2025-03-11',
    url: 'https://bis.doc.gov/2025/semiconductor-equipment-export-schedules',
    http_status: 200,
  },
  {
    id: 'doc-25',
    note_path: 'vault/ai/bluedot-streaming-orchestration.md',
    block_anchor: 'sec-backpressure',
    page_number: 3,
    title: 'Streaming Backpressure & Rate Limiting in Multi-Agent Search',
    excerpt:
      'Streaming first results in under two seconds while downstream Source-Validator checks run asynchronously keeps perceived search latency low without blocking pagination.',
    body:
      'Implementation patterns for bluedot_agents orchestration, Redis token-bucket rate limiting, and progressive UI-Agent hydration during 100-result semantic_search queries.',
    source: 'my_notes',
    tags: ['bluedot_agents', 'agent_architecture', 'mcp', 'semantic_search'],
    last_modified: '2026-11-30',
    url: 'https://deus.local/vault/ai/bluedot-streaming-orchestration.md#sec-backpressure',
    http_status: 200,
  },
  {
    id: 'doc-26',
    note_path: 'news/wired/open-weights-local-inference-2025.md',
    block_anchor: 'sec-quantization',
    page_number: 2,
    title: '4-Bit Quantized 8B Models Unlock Private Laptop RAG Pipelines',
    excerpt:
      'Advances in activation-aware quantization let Llama-class 8B models execute query expansion and re-ranking locally within 6GB unified memory at 45 tokens per second.',
    body:
      'Technology feature on local foundation_models inference, air-gapped knowledge_vault assistants, and private semantic_search workflows without cloud telemetry.',
    source: 'news',
    tags: ['foundation_models', 'semantic_search', 'agent_architecture'],
    last_modified: '2025-04-28',
    url: 'https://news.example.org/ai/local-8b-quantized-rag-2025',
    http_status: 200,
  },
  {
    id: 'doc-27',
    note_path: 'social/climate/arctic-permafrost-sensor-net-2024.md',
    block_anchor: 'post-2',
    page_number: 1,
    title: 'Boreal Field Station Logs on Permafrost Thaw Flux Sensors',
    excerpt:
      'Autonomous eddy-covariance towers across Svalbard and Alaska report higher winter soil respiration rates, prompting revisions to boreal carbon feedback parameters.',
    body:
      'Field researcher updates on global_warming, permafrost carbon_emissions monitoring, and climate_crisis telemetry networks deployed in late 2024.',
    source: 'social_media',
    tags: ['global_warming', 'carbon_emissions', 'climate_crisis'],
    last_modified: '2024-11-09',
    url: 'https://social.science.example/posts/permafrost-flux-2024',
    http_status: 200,
  },
  {
    id: 'doc-28',
    note_path: 'news/broken-mirror/climate-finance-cop-draft-2025.md',
    block_anchor: 'sec-loss-damage',
    page_number: 6,
    title: 'Draft Climate Finance Loss-and-Damage Allocation Mirror',
    excerpt:
      'Temporary mirror of 2025 multilateral climate finance draft tables covering adaptation grants and sovereign resilience bonds.',
    body:
      'Unverified third-party mirror discussing climate change finance, climate_crisis adaptation budgets, and carbon_emissions pledges. Origin server is currently offline (503).',
    source: 'news',
    tags: ['climate_crisis', 'carbon_emissions', 'energy_policy'],
    last_modified: '2025-11-02',
    url: 'https://mirror-down.example.invalid/climate-finance-cop-2025',
    http_status: 503,
  },
];

export function extractAllTags(documents: KnowledgeDocument[]): string[] {
  const tagSet = new Set<string>();
  for (const doc of documents) {
    for (const tag of doc.tags) {
      tagSet.add(tag);
    }
  }
  return Array.from(tagSet).sort();
}
