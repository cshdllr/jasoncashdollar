// Fixed portfolio examples, so the presentation works without location access
// or a network connection. Measurements are in 402-point display coordinates.
const storyWidgets = (() => {
  const book = {
    bookId:'53487237',
    title:'A Swim in a Pond in the Rain',
    description:['By George Saunders'],
    src:'../' + 'images/ig-fundraisers/home/swim-in-a-pond.png'
  };
  const hours = [['9 PM',38],['10 PM',39],['11 PM',39],['12 AM',38],['1 AM',38],['2 AM',38]];
  const cloud = '<path d="M6 15a3.8 3.8 0 0 1-.9-7.5A6.15 6.15 0 0 1 16.7 6a4.5 4.5 0 1 1 .5 9Z"/>';
  const cloudy = '<svg aria-hidden="true" viewBox="0 0 24 17">' + cloud + '</svg>';
  const night = '<svg aria-hidden="true" viewBox="0 0 24 17"><path d="M14.5 4C15 1.8 17.1.5 19.2.4q1 0 .4.9a3.35 3.35 0 0 0 3.5 5q1-.25.7.7A5.6 5.6 0 0 1 19 11a5 5 0 0 0-3.7-4.8Z"/><g transform="translate(-1 3) scale(.88)">' + cloud + '</g></svg>';
  const arrow = '<svg aria-hidden="true" viewBox="0 0 16 16"><path d="m1.6 7.6 12.1-5.7q1.35-.62.79.84L9 14.45q-.78 1.53-1.12-.18L7 9l-5.25-.18q-1.66-.12-.15-1.22Z"/></svg>';

  function hourly(tag) {
    return hours.map(([time,temp]) => '<' + tag + '><span>' + time + '</span>' +
      cloudy + '<strong>' + temp + '°</strong></' + tag + '>').join('');
  }

  function add(control,open) {
    const weather = control('ios-weather ios-home-widget','Weather, Louisville, 38°, partly cloudy');
    weather.innerHTML = '<span class="iw-current"><b>Louisville' + arrow + '</b><span>38°</span></span>' +
      '<span class="iw-conditions">' + night + 'Partly Cloudy<br>H:54° L:28°</span>' +
      '<span class="iw-hours">' + hourly('span') + '</span>';
    const reading = control('ios-widget ios-home-widget','Open Library, ' + book.title + ' by George Saunders');
    reading.innerHTML = '<img src="' + book.src + '" alt="" draggable="false">' +
      '<strong>A Swim in a Pond in<br>the Rain: In Which Four Russians Give a Master Class on Writing, Reading, and Life</strong>' +
      '<span>Saunders, George</span>';
    if (open) {
      weather.onclick = () => open('weather',weather);
      reading.onclick = () => open('bookshelf',reading);
    }
    return [weather,reading];
  }

  function forecast() {
    const view = document.createElement('div');
    view.className = 'iw-forecast';
    view.innerHTML = '<h1>Louisville</h1><div class="iw-summary" aria-live="polite"></div>' +
      '<div class="iw-range">H:54° L:28°</div><div class="iw-detail"><h2>Hourly forecast</h2>' +
      '<div class="iw-hours">' + hourly('button') + '</div></div>';
    const summary = view.querySelector('.iw-summary');
    const buttons = view.querySelectorAll('button');
    function select(hour) {
      const [time,temp] = hours[hour] || ['Now',38];
      summary.innerHTML = '<div>' + temp + '°</div>' + (hour < 0 ? 'Partly Cloudy' : 'Cloudy · ' + time);
      buttons.forEach((button,i) => button.setAttribute('aria-pressed',i === hour));
    }
    buttons.forEach((button,i) => {
      button.onclick = () => select(button.getAttribute('aria-pressed') === 'true' ? -1 : i);
    });
    select(-1);
    return view;
  }
  return {add,book,forecast};
})();
