import React from 'react';
import {G} from 'react-native-svg';
import {Simulation} from './soapSimulation';
import {SoapBarArt} from './FactoryMaterials';
export default function FactorySlab({run,color,stamp}:{run:Simulation;color:string;stamp:string}){const xs=[130,...(run.cuts.includes(0)?[310]:[]),...(run.cuts.includes(1)?[490]:[]),670],ys=[170,...(run.cuts.includes(2)?[320]:[]),470];return <G>{ys.slice(0,-1).flatMap((y,row)=>xs.slice(0,-1).map((x,col)=>{const w=xs[col+1]-x,h=ys[row+1]-y,index=row*3+col;return <SoapBarArt key={`${x}-${y}`} x={x+w/2} y={y+h/2} width={w-(xs.length>2?8:0)} height={h-(ys.length>2?9:0)} color={color} stamp={run.cuts.length===3&&run.stamped.includes(index)?stamp:''} stampStyle={run.choices.stampStyle}/>;}))}</G>;}
