// Metres throughout the pedestrian world. Scale a prop by its use, never by the
// building envelope. Board coordinates stay in rule units until the table mount.
export const human=Object.freeze({eye:1.60,desk:.75,seat:.45,rail:1.10,walk:1.72,jog:4.60})
export const chess=Object.freeze({
 width:1.26,depth:.94,height:human.desk,seatDistance:.81,
 cell:.055,frameCells:13.436,thicknessCells:.405
})
