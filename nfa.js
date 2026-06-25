
function addExplicitConcat(regex) {
    let res = "";
    for (let i = 0; i < regex.length; i++) {
        let c1 = regex[i]; res += c1;
        if (i + 1 < regex.length) {
            let c2 = regex[i + 1];
            if ((c1 !== '(' && c1 !== '|') && (c2 !== '*' && c2 !== '|' && c2 !== ')')) res += '.';
        }
    }
    return res;
}

function toPostfix(regex) {
    let precedence = { '*': 3, '.': 2, '|': 1, '(': 0 };
    let postfix = "", stack = [];
    for (let c of regex) {
        if (c === '(') stack.push(c);
        else if (c === ')') {
            while (stack.length > 0 && stack[stack.length - 1] !== '(') postfix += stack.pop();
            stack.pop();
        } else if (precedence[c] !== undefined) {
            while (stack.length > 0 && precedence[stack[stack.length - 1]] >= precedence[c]) postfix += stack.pop();
            stack.push(c);
        } else postfix += c;
    }
    while (stack.length > 0) postfix += stack.pop();
    return postfix;
}


let stateCounter = 0, postfixStr = "", currentStep = 0;
let evalStack = [], nodesData, edgesData, network;
let lastHighlightedNodes = [], lastHighlightedEdges = [];


function logMessage(msg) {
    let logDiv = document.getElementById('logContainer');
    let entry = document.createElement('div');
    entry.className = 'log-entry';
    entry.innerHTML = msg;
    logDiv.appendChild(entry);
    logDiv.scrollTop = logDiv.scrollHeight;
}

function newState() {
    let id = stateCounter++;
    nodesData.add({ 
        id: id, 
        label: 'q' + id, 
        shape: 'circle', 
       
        color: { background: '#ffffff', border: '#7ba1d2' }, 
        font: { color: '#475569', size: 16 } 
    });
    return id;
}

function addEdge(from, to, symbol) {
    let id = 'e' + from + '_' + to + '_' + Math.random();
    edgesData.add({ 
        id: id, 
        from: from, 
        to: to, 
        label: symbol, 
        arrows: 'to', 
        font: { align: 'top', color: '#64748b', size: 16, strokeWidth: 0 }, 
        color: { color: '#cbd5e1' }, 
        smooth: { type: 'curvedCW', roundness: 0.2 } 
    });
    return id;
}


function highlightAction(nodes, edges) {
    
    lastHighlightedNodes.forEach(id => nodesData.update({ id: id, borderWidth: 1, shadow: false, color: { background: '#ffffff', border: '#7ba1d2' } }));
    lastHighlightedEdges.forEach(id => edgesData.update({ id: id, width: 1, color: { color: '#cbd5e1' } }));

    
    nodes.forEach(id => nodesData.update({ id: id, borderWidth: 3, shadow: { enabled: true, color: 'rgba(251, 168, 127, 0.4)' }, color: { background: '#ffedd5', border: '#fba87f' } }));
    edges.forEach(id => edgesData.update({ id: id, width: 3, color: { color: '#fba87f' } }));

    lastHighlightedNodes = nodes;
    lastHighlightedEdges = edges;
}

function initSimulation() {
    let input = document.getElementById("regexInput").value.trim();
    if(!input) return;

    let withConcat = addExplicitConcat(input);
    postfixStr = toPostfix(withConcat);

    document.getElementById('postfixInfo').innerHTML = `<b>Postfix:</b> <span style="color:#fba87f">${postfixStr}</span><br><b>Açık Regex:</b> ${withConcat}`;
    document.getElementById('logContainer').innerHTML = '';
    document.getElementById('statusBadge').style.display = 'none';
    document.getElementById('btnStep').disabled = false;

    logMessage(`Simülasyon başlatıldı. Postfix dizilimi üzerinden adım adım ilerlenecek.`);

    stateCounter = 0; currentStep = 0; evalStack = [];
    nodesData = new vis.DataSet(); edgesData = new vis.DataSet();
    
    let options = { physics: false, layout: { hierarchical: { enabled: true, direction: 'LR', sortMethod: 'directed', levelSeparation: 150, nodeSpacing: 80 } } };
    network = new vis.Network(document.getElementById('mynetwork'), { nodes: nodesData, edges: edgesData }, options);
}

function nextStep() {
    if (currentStep >= postfixStr.length) return finishSimulation();
    
    let c = postfixStr[currentStep];
    let newNodes = [], newEdges = [];

    logMessage(`Sıradaki karakter: <span class="highlight-char">${c}</span>`);

    if (c === '*') {
        let n = evalStack.pop();
        let s = newState(), e = newState();
        newNodes = [s, e];
        newEdges = [addEdge(s, n.start, 'ε'), addEdge(s, e, 'ε'), addEdge(n.end, n.start, 'ε'), addEdge(n.end, e, 'ε')];
        evalStack.push({ start: s, end: e });
        logMessage(`Kleene Yıldızı (*) uygulandı. Epsilon (ε) oklarıyla döngü bağları kuruldu.`);
    } else if (c === '.') {
        let n2 = evalStack.pop(), n1 = evalStack.pop();
        newEdges = [addEdge(n1.end, n2.start, 'ε')];
        evalStack.push({ start: n1.start, end: n2.end });
        logMessage(`Birleştirme (.) uygulandı. İki parça uç uca eklendi.`);
    } else if (c === '|') {
        let n2 = evalStack.pop(), n1 = evalStack.pop();
        let s = newState(), e = newState();
        newNodes = [s, e];
        newEdges = [addEdge(s, n1.start, 'ε'), addEdge(s, n2.start, 'ε'), addEdge(n1.end, e, 'ε'), addEdge(n2.end, e, 'ε')];
        evalStack.push({ start: s, end: e });
        logMessage(`Veya (|) uygulandı. Karar ağacı için paralel yollar açıldı.`);
    } else {
        let s = newState(), e = newState();
        newNodes = [s, e];
        newEdges = [addEdge(s, e, c)];
        evalStack.push({ start: s, end: e });
        logMessage(`Literal eklendi. '${c}' için yeni bir geçiş yaratıldı.`);
    }

    highlightAction(newNodes, newEdges);
    currentStep++;

    if (currentStep >= postfixStr.length) {
        document.getElementById('btnStep').innerText = "Bitir & Göster";
    }
}

function finishSimulation() {
    let final = evalStack[0];
    
    
    nodesData.update({ id: final.start, label: "q"+final.start+"\n(START)", color: { background: '#dcfce7', border: '#81c784' }, borderWidth: 2 });
    nodesData.update({ id: final.end, label: "q"+final.end+"\n(ACCEPT)", color: { background: '#ffe4e6', border: '#fca5a5' }, borderWidth: 3 });
    
    
    highlightAction([], []);
    
    logMessage(`<br><strong style="color:#81c784">Simülasyon Tamamlandı!</strong><br>Düğümleri fareyle sürükleyip inceleyebilirsiniz.`);
    
    document.getElementById('statusBadge').style.display = 'block';
    document.getElementById('btnStep').disabled = true;
    document.getElementById('btnStep').innerText = "Sonraki Adım";
    
   
    network.setOptions({ 
        layout: { 
            hierarchical: { enabled: false } 
        },
        physics: { 
            enabled: false 
        }
    }); 
}

document.getElementById('fileInput').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    const dropdown = document.getElementById('regexDropdown');
    
    reader.onload = function(e) {
        const content = e.target.result;
        let regexArray = [];

        try {
            if (file.name.endsWith('.json')) {
                const data = JSON.parse(content);
                // "regexList" dizisi varsa onu al, yoksa tekli "regex" anahtarını diziye çevir
                if (data.regexList && Array.isArray(data.regexList)) {
                    regexArray = data.regexList;
                } else if (data.regex) {
                    regexArray = [data.regex];
                } else {
                    return alert("JSON formatı hatalı! 'regexList' veya 'regex' anahtarı bulunamadı.");
                }
            } else {
                
                regexArray = content.split('\n').map(line => line.trim()).filter(line => line.length > 0);
            }

           
            dropdown.innerHTML = '<option value="">-- Dosyadaki Örnekler --</option>';
            regexArray.forEach((regex, index) => {
                let option = document.createElement('option');
                option.value = regex;
                option.text = `Örnek ${index + 1}: ${regex}`;
                dropdown.appendChild(option);
            });

           
            if (regexArray.length > 0) {
                dropdown.style.display = 'block';
                logMessage(`📂 <b>${file.name}</b> dosyasından ${regexArray.length} adet regex başarıyla yüklendi.`);
            }

        } catch (err) {
            alert("Dosya okuma hatası: " + err.message);
        }
    };
    reader.readAsText(file);
});


function selectFromDropdown() {
    const dropdown = document.getElementById('regexDropdown');
    const selectedRegex = dropdown.value;
    if (selectedRegex) {
        document.getElementById('regexInput').value = selectedRegex;
        logMessage(`🎯 Seçilen Regex: <span class="highlight-char">${selectedRegex}</span> (Şimdi Başlat'a basabilirsiniz)`);
    }
}
window.onload = initSimulation;