'use strict';
(function(){
const DB='raf-procedimentos-private-v1';
function clear(){return new Promise((resolve,reject)=>{const req=indexedDB.deleteDatabase(DB);req.onsuccess=()=>resolve();req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Armazenamento ocupado em outra aba.'));});}
window.RAFProcedureAccess=Object.freeze({clear});
})();
