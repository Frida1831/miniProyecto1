/* ================================
VARIABLES GLOBALES
================================ */
let participantes = [];
let exclusiones = [];

/* ================================
FUNCIONES DE ALERTA
================================ */
function alertaError(mensaje){
    Swal.fire({ icon:"error", title:"Oops", text:mensaje, confirmButtonColor:"#CFA7E8" });
}
function alertaWarning(mensaje){
    Swal.fire({ icon:"warning", title:"Atención", text:mensaje, confirmButtonColor:"#CFA7E8" });
}
function alertaSuccess(mensaje){
    Swal.fire({ icon:"success", title:"Perfecto", text:mensaje, confirmButtonColor:"#CFA7E8" });
}

/* ================================
INICIALIZACIÓN
================================ */
document.addEventListener("DOMContentLoaded", () => {
    cargarEvento();
    configurarDropZone();
});

/* ================================
LÓGICA DE PASOS Y NUEVAS FUNCIONES
=============================== */
function siguientePaso(paso){
    if(paso === 2){
        const org = document.getElementById("organizador")?.value.trim();
        const participa = document.getElementById("participa")?.checked;
        if(org === ""){ alertaWarning("Ingresa el nombre del organizador"); return; }
        if(participa && !participantes.includes(org)){
            participantes.push(org);
            renderParticipantes();
        }
    }
    for(let i=1; i<=6; i++){
        const p = document.getElementById("paso"+i);
        if(p) p.classList.add("d-none");
    }
    document.getElementById("paso"+paso).classList.remove("d-none");
}

function preguntarExclusiones() {
    if(participantes.length < 2) {
        alertaWarning("Agrega al menos 2 participantes antes de continuar");
        return;
    }
    Swal.fire({
        title: '¿Hay exclusiones?',
        text: "¿Deseas evitar que ciertas personas se regalen entre sí?",
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Sí, configurar',
        cancelButtonText: 'No, saltar',
        confirmButtonColor: "#CFA7E8"
    }).then((result) => {
        if (result.isConfirmed) { siguientePaso(3); } 
        else { siguientePaso(4); }
    });
}

function toggleOtroEvento() {
    const select = document.getElementById("tipoEvento");
    const input = document.getElementById("eventoNombre");
    input.classList.toggle("d-none", select.value !== "otro");
}

function toggleOtroPresupuesto() {
    const select = document.getElementById("presupuestoSelect");
    const input = document.getElementById("presupuestoCustom");
    input.classList.toggle("d-none", select.value !== "otro");
}

function setFecha(valor) {
    document.getElementById("fecha").value = valor;
}

/* ================================
PARTICIPANTES & DRAG AND DROP
================================ */
function agregarParticipante(){
    const input = document.getElementById("nuevoParticipante");
    const nombre = input.value.trim();
    if(nombre === ""){ alertaWarning("Ingresa un nombre válido"); return; }
    if(participantes.includes(nombre)){ alertaError("Ese participante ya existe"); return; }
    participantes.push(nombre);
    input.value="";
    renderParticipantes();
}

function renderParticipantes(){
    const lista = document.getElementById("listaParticipantes");
    const dragList = document.getElementById("dragList");
    if(lista) lista.innerHTML="";
    if(dragList) dragList.innerHTML="";

    participantes.forEach((persona, index)=>{
        if(lista){
            lista.innerHTML += `<li class="list-group-item participante-item d-flex justify-content-between">
                ${persona} <button class="btn btn-sm btn-remove" onclick="eliminarParticipante(${index})">✕</button>
            </li>`;
        }
        if(dragList){
            dragList.innerHTML += `<li class="list-group-item participante-item mb-2" draggable="true" id="drag-${index}" ondragstart="drag(event)">${persona}</li>`;
        }
    });
}

function eliminarParticipante(index){
    participantes.splice(index,1);
    renderParticipantes();
}

function configurarDropZone(){
    const dropZone=document.getElementById("dropZone");
    if(!dropZone) return;
    dropZone.addEventListener("dragover", e=>e.preventDefault());
    dropZone.addEventListener("drop", e=>{
        e.preventDefault();
        const id=e.dataTransfer.getData("text");
        const elemento=document.getElementById(id);
        if(!elemento) return;
        mostrarSelectorExclusion(elemento.innerText);
    });
}

function drag(e){ e.dataTransfer.setData("text",e.target.id); }

function mostrarSelectorExclusion(personaOrigen){
    let posibles = participantes.filter(p => p !== personaOrigen);
    let opciones = {};
    posibles.forEach(p => opciones[p] = p);

    Swal.fire({
        title: `${personaOrigen} no puede regalar a:`,
        input: "select",
        inputOptions: opciones,
        inputPlaceholder: "Selecciona un participante",
        showCancelButton: true,
        confirmButtonColor:"#CFA7E8"
    }).then((result)=>{
        if(result.isConfirmed){
            if(exclusiones.some(e => e.de === personaOrigen && e.para === result.value)){
                alertaWarning("Esa exclusión ya existe"); return;
            }
            exclusiones.push({ de: personaOrigen, para: result.value });
            renderExclusiones();
        }
    });
}

function renderExclusiones(){
    const lista=document.getElementById("listaExclusiones");
    if(!lista) return;
    lista.innerHTML="";
    exclusiones.forEach((e,index)=>{
        lista.innerHTML+=`<li class="list-group-item exclusion-item d-flex justify-content-between">
            ${e.de} ❌ ${e.para} <button class="btn btn-sm btn-remove" onclick="eliminarExclusion(${index})">✕</button>
        </li>`;
    });
}

function eliminarExclusion(index){
    exclusiones.splice(index,1);
    renderExclusiones();
}

/* ================================
LOCALSTORAGE: GUARDAR Y LEER
================================ */
function guardarEvento(){
    if (participantes.length < 2){ alertaWarning("Mínimo 2 participantes"); return; }

    const tipoE = document.getElementById("tipoEvento").value;
    const nombreFinal = tipoE === "otro" ? document.getElementById("eventoNombre").value : tipoE;

    const preSel = document.getElementById("presupuestoSelect").value;
    const montoFinal = preSel === "otro" ? document.getElementById("presupuestoCustom").value : preSel;

    const evento = {
        organizador: document.getElementById("organizador")?.value || "",
        participa: document.getElementById("participa")?.checked || false,
        participantes: participantes,
        exclusiones: exclusiones,
        nombreEvento: nombreFinal || "Intercambio",
        fecha: document.getElementById("fecha")?.value || "Sin fecha",
        presupuesto: montoFinal || "0"
    };

    localStorage.setItem("eventoGiftSwap", JSON.stringify(evento));
    alertaSuccess("🎉 Evento guardado correctamente");
}

function verResumenLocal(){
    // LEER DIRECTAMENTE DE STORAGE (No de variables RAM)
    const storageData = localStorage.getItem("eventoGiftSwap");
    if(!storageData){ alertaError("No hay datos guardados."); return; }
    
    const datos = JSON.parse(storageData);
    const listaEx = datos.exclusiones.length > 0 
        ? datos.exclusiones.map(e => `• ${e.de} → ${e.para}`).join("<br>") 
        : "Ninguna";

    Swal.fire({
        title: '<strong>Resumen del Almacenamiento</strong>',
        html: `
            <div style="text-align: left; font-size: 0.9rem;">
                <p><strong>Organizador(a):</strong> ${datos.organizador}</p>
                <p><strong>Celebración:</strong> ${datos.nombreEvento}</p>
                <p><strong>Fecha:</strong> ${datos.fecha}</p>
                <p><strong>Presupuesto:</strong> $${datos.presupuesto}</p>
                <hr>
                <p><strong>Participantes (${datos.participantes.length}):</strong><br> ${datos.participantes.join(", ")}</p>
                <p><strong>Relación de Exclusiones:</strong><br> ${listaEx}</p>
            </div>
        `,
        confirmButtonColor: "#CFA7E8"
    });
}

function cargarEvento(){
    const datos=JSON.parse(localStorage.getItem("eventoGiftSwap"));
    if(!datos) return;
    participantes=datos.participantes||[];
    exclusiones=datos.exclusiones||[];
    renderParticipantes();
    renderExclusiones();
}

/* ================================
SORTEO (Misma lógica robusta)
================================ */
function realizarSorteo(){
    const datos=JSON.parse(localStorage.getItem("eventoGiftSwap"));
    if(!datos){ alertaWarning("No hay evento guardado"); return; }
    
    let intentos=0;
    let resultados;
    while(intentos < 1000){
        resultados = generarAsignacion([...datos.participantes], datos.exclusiones);
        if(resultados) break;
        intentos++;
    }
    if(!resultados){ alertaError("Exclusiones imposibles de resolver"); return; }
    mostrarResultados(resultados);
}

function generarAsignacion(participantes, exclusiones){
    let disponibles=[...participantes];
    let resultados={};
    for(let persona of participantes){
        let posibles=disponibles.filter(p=> p!==persona && !exclusiones.some(e=> e.de===persona && e.para===p));
        if(posibles.length===0) return null;
        let elegido=posibles[Math.floor(Math.random()*posibles.length)];
        resultados[persona]=elegido;
        disponibles=disponibles.filter(p=>p!==elegido);
    }
    return resultados;
}

function mostrarResultados(resultados){
    const div = document.getElementById("resultados");
    if(!div) return;
    div.innerHTML="";
    let delay = 0;
    let total = Object.keys(resultados).length;
    let contador = 0;

    for(let persona in resultados){
        setTimeout(()=>{
            div.innerHTML += `
            <div class="col-12 col-md-6 col-lg-4 mb-4 d-flex justify-content-center">
                <div class="flip-card">
                    <div class="flip-card-inner">
                        <div class="flip-card-front"><h4>🎁 ${persona}</h4><p>Click para ver</p></div>
                        <div class="flip-card-back"><p>Regala a</p><h3>${resultados[persona]}</h3></div>
                    </div>
                </div>
            </div>`;
            document.querySelectorAll(".flip-card").forEach(card => {
                card.onclick = () => card.querySelector(".flip-card-inner").classList.toggle("flip");
            });
            contador++;
            if(contador === total) { confetti({ particleCount: 200, spread: 120, origin: { y: 0.6 } }); }
        }, delay);
        delay += 500;
    }
}