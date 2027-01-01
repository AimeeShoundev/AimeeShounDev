import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
createServer(async(req,res)=>{
  const path=req.url.split('?')[0].replace(/^\/SewerSurfersThreeJs\//,'')
  try {
    let data=await readFile(path||'index.html')
    if(path==='game.mjs')data=data.toString().replace('Date.now()', '42').replace('antialias: true','antialias: true, preserveDrawingBuffer: true')+'\nwindow.inspect=()=>({world,ride,score,targets,clowns,obstacles,gun,music,renderer,shoot,frame})'
    const type=path.endsWith('png')?'image/png':path.endsWith('css')?'text/css':path.endsWith('js')?'text/javascript':path.endsWith('glb')?'model/gltf-binary':'text/html'
    res.writeHead(200,{'Content-Type':type}).end(data)
  } catch {res.writeHead(404).end()}
}).listen(8049,'127.0.0.1')
