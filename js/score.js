// "The Sun Below" — eight bars in D minor, one shared eighth-note clock.
// Keep the harmony running through transitions so that sustained notes can decay.
const chords=[
  [38,45,53,60,64],[34,41,50,57,60],[41,48,57,60,65],[36,43,52,55,62],
  [38,45,53,57,64],[34,41,50,53,60],[31,38,46,53,57],[33,40,49,55,64]
];
const melody=[
  [74,0,69,0,0,72,76,0],[77,0,0,74,0,69,0,0],
  [72,0,69,0,65,0,0,67],[64,0,0,0,67,0,72,0],
  [74,0,81,0,0,79,76,0],[77,0,74,0,72,0,69,0],
  [70,0,67,0,62,0,65,0],[64,0,69,0,73,0,0,0]
];
// A different arpeggio and rhythm for each region, over the shared eight bars.
const motifs=[
  [0,-1,-1,2,-1,-1,1,-1],[1,-1,3,2,-1,3,-1,4],[0,0,-1,1,0,-1,2,1],
  [4,-1,3,-1,2,-1,-1,3],[1,-1,2,3,-1,1,2,-1],[3,4,3,2,1,2,3,4],[0,-1,3,-1,-1,2,1,0]
];
const hz=n=>440*2**((n-69)/12);
export function score(){
  let next=0,step=0,intensity=0;
  return (now,g,play)=>{
    const target=g.awake>0?4:g.boss?(g.enraged?3:2):g.elite?1:0;
    if(next<now)next=now+.012;
    while(next<now+.12){
      intensity+=Math.sign(target-intensity)*Math.min(.36,Math.abs(target-intensity));
      const beat=step%8,bar=Math.floor(step/8)%8;
      const chord=chords[bar], pulse=30/(84+12*intensity);
      const note=(n,level,length,attack=.012,type='triangle',delay=0,ratio=1)=>{
        const shift=[0,3,-2,5,-5,7,-4][g.zone||0];
        const f=hz(n+shift)*ratio;
        play(next+delay,length,level,f,f,type,attack);
      };
      if(!beat){
        for(const n of chord.slice(1)){
          note(n,.105,pulse*12,pulse*1.7);
          note(n,.064,pulse*11,pulse*2,'sine',0,1.004);
        }
        note(chord[0],.24,pulse*10,.08,'sine');
      }
      const zone=g.zone||0,index=motifs[zone][beat];
      if(index>=0)note(chord[index]+(zone===3||zone===5?12:0),.057,pulse*2,.012,'sine');
      const lead=melody[bar][beat];
      if(lead){
        note(lead,.116,1.35);
        note(lead+12,.037,.38,.004,'sine');
        note(lead,.035,.85,.04,'sine',pulse*1.5);
      }
      const bass=chord[[0,1,0,2,0,1,2,1][beat]];
      if(intensity>0){
        note(bass,.078*intensity,pulse*1.65,.026);
        if(beat===0||beat===4||beat===7)play(next,.49,.25*intensity,127,43,'sine',.008);
      }
      if(intensity>1){
        const drums=intensity-1;
        if(beat===2||beat===6)play(next,.26,.23*drums,1800,260,'bandpass',.009);
        if(beat%2===0)note(chord[2],.056*drums,.55,.11,'triangle',0,.995);
        play(next,.1,.064*drums,6700,3200,'highpass');
      }
      if(intensity>2)note(chord[1]+12,(intensity-2)*.098,pulse,.02,'triangle',pulse/2);
      step=(step+1)%64;
      next+=pulse;
    }
  };
}
