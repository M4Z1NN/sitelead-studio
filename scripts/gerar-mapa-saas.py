"""Renderiza os processos do SaaS com o visualizador nativo do Graphify."""

import json
from pathlib import Path

import networkx as nx
from graphify.exporters.html import to_html


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "docs/Mapa-SaaS-processos.txt"
OUTPUT = ROOT / ".runtime/mapa-saas/graph.html"
STATUS = {"L": "Funciona por API local", "P": "Parcial", "F": "Planejado"}


def load_processes():
    graph = nx.DiGraph()
    phases = {}
    groups = {}
    details = {}
    relations = []
    for raw in SOURCE.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("@ "):
            phase = len(phases)
            phases[phase] = line[2:]
            groups[phase] = []
        elif ">" in line.split("|", 1)[0]:
            route, explanation = map(str.strip, line.split("|", 1))
            origin, destination = map(str.strip, route.split(">"))
            relations.append((origin, destination, explanation))
        else:
            key, label, status, description = map(str.strip, line.split("|"))
            if key in graph:
                raise ValueError(f"Processo duplicado: {key}")
            graph.add_node(key, label=label, file_type=STATUS[status])
            groups[phase].append(key)
            details[key] = description
    for origin, destination, explanation in relations:
        if origin not in graph or destination not in graph or graph.has_edge(origin, destination):
            raise ValueError(f"Relação inválida ou duplicada: {origin} > {destination}")
        status = (graph.nodes[origin]["file_type"], graph.nodes[destination]["file_type"])
        graph.add_edge(origin, destination, relation=explanation,
                       confidence="EXTRACTED" if status == (STATUS["L"], STATUS["L"]) else "PREVISTO")
    return graph, phases, groups, details, relations


def add_process_panel(html, details, relations):
    start = html.index("function showInfo(nodeId)")
    end = html.index("function focusNode(nodeId)", start)
    data = json.dumps({"descriptions": details, "relations": relations}, ensure_ascii=False)
    panel = """
const processDetails = PROCESS_DATA;
function showInfo(nodeId) {
  const node = nodesDS.get(nodeId);
  if (!node) return;
  document.getElementById('process-order').value = nodeId;
  const panel = document.getElementById('info-content');
  const summary = document.createElement('div');
  summary.innerHTML = `<div class="field"><b>${esc(node.label)}</b></div>
    <div class="field">${esc(node.community_name)} · ${esc(node.file_type)}</div>
    <p>${esc(processDetails.descriptions[nodeId])}</p>`;
  panel.replaceChildren(summary);
  for (const [index, title] of [[1, 'O que alimenta este processo'], [0, 'O que este processo gera ou altera']]) {
    const connections = processDetails.relations.filter(relation => relation[index] === nodeId);
    if (!connections.length) continue;
    const heading = document.createElement('h3');
    heading.textContent = title;
    panel.append(heading);
    for (const relation of connections) {
      const other = nodesDS.get(relation[1 - index]);
      const button = document.createElement('button');
      button.className = 'process-link';
      button.innerHTML = `<strong>${esc(other.label)}</strong><span>${esc(relation[2])}</span>`;
      button.addEventListener('click', () => {
        focusNode(other.id);
        panel.focus();
      });
      panel.append(button);
    }
  }
}

const order = document.getElementById('process-order');
for (const name of [...new Set(RAW_NODES.map(node => node.community_name))].sort()) {
  const group = document.createElement('optgroup');
  group.label = name;
  for (const node of RAW_NODES.filter(node => node.community_name === name)) {
    group.append(new Option(node.label, node.id));
  }
  order.append(group);
}
order.addEventListener('change', () => {
  if (order.value) focusNode(order.value);
});
""".replace("PROCESS_DATA", data.replace("<", r"\u003c"))
    html = html[:start] + panel + html[end:]
    html = html.replace('<div id="search-wrap">', '''<div id="search-wrap">
    <h1>Mapa do SaaS</h1>
    <label for="process-order">Processos na ordem da operação</label>
    <select id="process-order"><option value="">Escolha uma etapa</option></select>''')
    html = html.replace('placeholder="Search nodes..."', 'placeholder="Buscar processos…" aria-label="Buscar processos"')
    html = html.replace('id="info-content"', 'id="info-content" tabindex="-1" aria-live="polite"')
    html = html.replace("Node Info", "Detalhes do processo").replace("Communities", "Fases").replace("Select All", "Todas as fases")
    return html.replace("</head>", """<style>
    #search-wrap h1 { font-size: 16px; margin-bottom: 8px; }
    #search-wrap label { display: block; font-size: 12px; }
    #process-order { width: 100%; margin: 4px 0 8px; background: var(--bg); color: var(--text); }
    #info-content p, #info-content h3 { margin: 8px 0 4px; line-height: 1.45; }
    #info-content h3 { font-size: 13px; }
    .process-link { display: block; width: 100%; margin: 5px 0; padding: 6px; text-align: left;
      background: var(--bg); color: var(--text); border: 1px solid var(--border); border-radius: 5px; cursor: pointer; }
    .process-link span { display: block; margin-top: 3px; color: var(--text-2); }
    .process-link:focus-visible { outline: 2px solid #72a9ff; }
    @media (max-width: 640px) {
      body { flex-direction: column; height: 100dvh; }
      #graph { min-height: 44vh; }
      #sidebar { width: 100%; min-height: 0; flex: 1; }
    }
  </style></head>""", 1)


def main():
    graph, phases, groups, details, relations = load_processes()
    if not nx.is_weakly_connected(graph):
        raise ValueError("O mapa contém processos desconectados.")
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    to_html(graph, groups, str(OUTPUT), phases)
    OUTPUT.write_text(add_process_panel(OUTPUT.read_text(encoding="utf-8"), details, relations), encoding="utf-8")
    print(f"{graph.number_of_nodes()} processos, {graph.number_of_edges()} relações, {len(phases)} fases — {OUTPUT}")


if __name__ == "__main__":
    main()
