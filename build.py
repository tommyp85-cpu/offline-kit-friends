#!/usr/bin/env python3
"""Puts the pages together. Run after changing anything in src/: python3 build.py"""
import re,json,hashlib,os
D=os.path.dirname(os.path.abspath(__file__));R=lambda f:open(os.path.join(D,f),encoding='utf8').read()
def W(f,s):open(os.path.join(D,f),'w',encoding='utf8').write(s)
app=R('index.html');css=re.search(r'<style id="css">([\s\S]*?)</style>',app)[1];js=re.search(r'<script id="js">([\s\S]*?)</script>',app)[1]
eng=js[:js.index("(function(){'use strict';\nvar VER")].replace('var MapE=','var PV=')
content=''.join(R('src/'+f) for f in('content1.js','content2.js','content3.js','content4.js','content5.js','content5b.js'));W('src/content.js',content)
code='\n'.join([eng,content,R('src/mapbuild.js'),R('src/ask.js'),R('src/maker.js')]);assert '</script' not in code
W('make.html',R('src/make.src.html').replace('/*CSS*/',css+R('src/maker.css')).replace('/*JS*/',code))
files=['index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-mask.png']
v=hashlib.sha1(b''.join(open(os.path.join(D,f),'rb').read() for f in files)+R('src/sw.src.js').encode()).hexdigest()[:10]
W('sw.js',R('src/sw.src.js').replace('__V__',v));print('built',v,len(R('make.html'))//1024,'KB')
