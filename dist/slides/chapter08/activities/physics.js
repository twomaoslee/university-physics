/* Dimensionless X=q/q0; the vacuum density is the standard normal. */
(function(root){
 'use strict';
 const normalDensity=x=>Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);
 function mixtureDensity(x){const r=(x*x-1)/Math.sqrt(2);return normalDensity(x)*(1+r*r)/2;}
 function superpositionDensity(x,phi){const r=(x*x-1)/Math.sqrt(2);return Math.max(0,normalDensity(x)*(1+r*r+2*r*Math.cos(phi))/2);}
 function normalSample(random=Math.random){let u=0;while(u===0)u=random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*random());}
 function moments(values){if(!values.length)return {n:0,mean:0,variance:0};const mean=values.reduce((a,b)=>a+b,0)/values.length;return {n:values.length,mean,variance:values.reduce((a,b)=>a+(b-mean)**2,0)/values.length};}
 function histogram(values,min=-4,max=4,width=.25){const bins=Array(Math.round((max-min)/width)).fill(0);let outside=0;for(const x of values){const i=Math.floor((x-min)/width);if(i>=0&&i<bins.length)bins[i]++;else outside++;}return {bins,outside,densities:bins.map(n=>values.length?n/(values.length*width):0),min,max,width};}
 const api={normalDensity,mixtureDensity,superpositionDensity,normalSample,moments,histogram,variance:phi=>3+Math.sqrt(2)*Math.cos(phi)};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.CourseExamplePhysics=api;
})(typeof window!=='undefined'?window:globalThis);
