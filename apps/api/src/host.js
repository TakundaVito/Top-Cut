import express from 'express';
import helmet from 'helmet';
import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';
import {createApp} from './app.js';

const app=express();
app.set('trust proxy',1);
app.use(helmet({contentSecurityPolicy:false}));
const api=createApp();
api.set('trust proxy',1);
app.use('/api',api);
const directory=fileURLToPath(new URL('../../client/dist/',import.meta.url));
if(!existsSync(directory+'index.html'))throw Error('Web export is missing. Run npm run build:web first.');
app.use(express.static(directory));
app.get('/{*path}',(req,res,next)=>{
 if(!req.accepts('html'))return next();
 res.sendFile(directory+'index.html');
});
const server=app.listen(Number(process.env.PORT??4000),'0.0.0.0',()=>console.log('Top Cut web and API are ready'));
process.on('SIGTERM',()=>{server.close(()=>process.exit(0));setTimeout(()=>process.exit(1),25000).unref();});
