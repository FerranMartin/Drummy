// El camino «Rock, disco y funk» en catalán
export default {
  name: 'Rock, disco i funk',
  description: 'Els ritmes de tres estils, amb una cançó al final de cadascun i un popurri per acabar.',
  lessons: {
    'rock-ride': {
      name: 'Rock: del charles al ride',
      tip: 'Un compàs amb el charles i un altre amb el ride. Moltes cançons canvien així de l’estrofa a la tornada.',
      count: 'El bombo i la caixa no canvien; només es mou la mà dreta.',
    },
    'rock-directo': {
      name: 'Rock: més bombo',
      tip: 'Dos bombos a l’1 i dos al 3. Empeny molt: subjecta’l amb el charles per no accelerar.',
      count: 'Bombo a «1 i» i a «3 i»; caixa al 2 i al 4.',
    },
    'rock-cancion': {
      name: 'Cançó de rock',
      tip: 'Estrofa amb el charles i tornada amb el ride i més bombo. El crash marca cada canvi.',
      count: 'Quatre compassos d’estrofa i quatre de tornada, dues vegades.',
    },
    'disco-contratiempo': {
      name: 'Disco: peu i mà fan torns',
      tip: 'Bombo a cada temps i charles just al mig. Si se t’ajunten, para, compta i torna a entrar.',
      count: 'Compta: bombo i, bombo i, bombo i, bombo i.',
    },
    disco: {
      name: 'Disco: amb la caixa',
      tip: 'La caixa cau amb el bombo al 2 i al 4. El charles continua sol, a les «i».',
      count: 'Compta: 1 i 2 i 3 i 4 i. El charles va amb les «i».',
    },
    'disco-cancion': {
      name: 'Cançó de disco',
      tip: 'El difícil és no parar el peu. Als remats descansa un moment i torna amb el crash.',
      count: 'Quatre compassos amb el charles i quatre amb el ride, dues vegades.',
    },
    'funk-uno': {
      name: 'Funk: el 3 calla',
      tip: 'El bombo esquiva el 3 i cau just després. Aquest buit és el que fa que soni a funk.',
      count: 'El bombo cau a l’1, a la «i» de l’1 i a la «i» del 3.',
    },
    'funk-bombo': {
      name: 'Funk: un bombo amagat',
      tip: 'El segon compàs afegeix un bombo a la «a» del 2, entre dos cops de charles. Toca’l suau.',
      count: 'Compta el 2 sencer: 2 e i a.',
    },
    'funk-caja': {
      name: 'Funk: la caixa contesta',
      tip: 'Un cop de caixa de més a la «a» del 2, quan ningú se l’espera. La mà dreta ni se n’adona.',
      count: 'La caixa cau al 2, a la «a» del 2 i al 4.',
    },
    'funk-cancion': {
      name: 'Cançó de funk',
      tip: 'Primer juga el bombo i després la caixa. No omplis els buits: en el funk el silenci també toca.',
      count: 'Remat de quatre cops als compassos 4, 8, 12 i 16.',
    },
    popurri: {
      name: 'El popurri',
      tip: 'Dos compassos de rock, dos de disco, dos de funk i tornada al rock. Pensa en l’estil següent abans que arribi.',
      count: 'El crash avisa de cada canvi d’estil.',
    },
  },
};
