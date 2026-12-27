'use strict';
window.ZZ_PERF_DIAGNOSTIC=true;
// Deliberately isolate a diagnostic run from normal progress on the same web origin.
const zzDiagnosticStore=new Map();
Object.defineProperty(window,'localStorage',{configurable:true,value:{
 get length(){return zzDiagnosticStore.size},
 key(i){return [...zzDiagnosticStore.keys()][i]??null},
 getItem(key){return zzDiagnosticStore.get(String(key))??null},
 setItem(key,value){zzDiagnosticStore.set(String(key),String(value))},
 removeItem(key){zzDiagnosticStore.delete(String(key))},
 clear(){zzDiagnosticStore.clear()}
}});
document.addEventListener('keydown',e=>{
 if(['Space','Escape','ArrowLeft','ArrowRight'].includes(e.code)
     && !e.target?.closest?.('button,input,textarea,select,[contenteditable]')){
  e.preventDefault();e.stopPropagation();
 }
},true);
