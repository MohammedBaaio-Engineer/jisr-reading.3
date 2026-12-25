 /* the boy on the first screen: twelve pictures of the run, sixteen of standing and breathing */
 const FW=420,FH=500;function sahm(ph,k,q){const u=ph-fl(ph),n=k?fl(u*12):fl(t/2.732*16)%16,sl=skid;px.clearRect(0,0,PX,PY);px.save();px.translate(330,630);px.rotate((-13*sl+q*3)*D);px.scale(1.16,1.16);px.drawImage(IM.boy,(n%7)*FW,(k?fl(n/7):2+fl(n/7))*FH,FW,FH,-FW/2,-FH+20,FW,FH);px.restore()}
