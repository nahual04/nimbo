# Separa cada voz en grafo (.onnx) y pesos de 8 bits (.bin)
import onnx,sys,json,struct,numpy as np
from onnx import numpy_helper as nh, external_data_helper as ed, TensorProto
k,out=sys.argv[1:3]
m=onnx.load(k+'.onnx');g=m.graph
ini={i.name:i for i in g.initializer}
# claude y daniela guardan constantes como nodos
eje={}
for n in g.node:
    if n.op_type=='Conv': eje[n.input[1]]=0
    elif n.op_type=='ConvTranspose': eje[n.input[1]]=1
    elif n.op_type=='MatMul':
        for x in n.input:
            if x in ini: eje[x]=len(ini[x].dims)-1
    elif n.op_type=='Gather' and n.input[0] in ini: eje[n.input[0]]=0
tab=[];cuerpo=bytearray();off=0
for t in g.initializer:
    if t.data_type!=TensorProto.FLOAT or np.prod(t.dims)<512: continue
    a=nh.to_array(t);n=a.size
    if t.name in eje and a.ndim>=2:
        x=eje[t.name];ax=tuple(i for i in range(a.ndim) if i!=x)
        s=np.abs(a).max(axis=ax,keepdims=True)/127;s[s==0]=1
        q=np.clip(np.round(a/s),-127,127).astype(np.int8)
        tab.append([int(np.prod(a.shape[:x])),a.shape[x],int(np.prod(a.shape[x+1:]))]);cuerpo+=s.astype('<f4').tobytes()+q.tobytes()
    else:
        tab.append([0,n,0]);cuerpo+=a.astype('<f2').tobytes()
    while len(cuerpo)%4: cuerpo+=b'\0'
    t.ClearField('raw_data');t.ClearField('float_data')
    t.data_location=TensorProto.EXTERNAL
    for c,v in (('location','pesos'),('offset',str(off)),('length',str(n*4))):
        e=t.external_data.add();e.key=c;e.value=v
    off+=n*4
grafo=m.SerializeToString()
cab=json.dumps({'grafo':len(grafo),'total':off,'tab':tab}).encode()
cab+=b' '*((4-len(cab)%4)%4)
rel=b'\0'*((4-len(grafo)%4)%4)
open(out,'wb').write(struct.pack('<I',len(cab))+cab+grafo+rel+cuerpo)
print(k,round((len(grafo))/1e6,2),'grafo',round(len(cuerpo)/1e6,1),'MB')
