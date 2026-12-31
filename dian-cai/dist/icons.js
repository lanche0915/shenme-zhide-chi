const paths={
 history:'M3 5v5h5 M3 10a9 9 0 1 1 1.6 7 M12 7v5l3 2',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.8q-1 .4-1 2M12 17h.01',
 menu:'M6 3h14v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M8 3v18M12 8h4M12 12h4',
 demo:'M4 5q4-2 8 1 4-3 9-1v14q-5-2-9 1-4-3-9-1V5ZM12 6v14',
 camera:'M4 6h4l2-3h4l2 3h4q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0M18 9h.1',
 edit:'M12 4H5q-2 0-2 2v13q0 2 2 2h13q2 0 2-2v-7M18 3a2.12 2.12 0 0 1 3 3L11 16l-4 1 1-4Z',
 sliders:'M3 7h5m4 0h9M3 17h10m4 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 reset:'M3 4v6h6M3.5 9a9 9 0 1 1 .5 7',
 minus:'M6 12h12',plus:'M5 12h14M12 5v14',x:'m6 6 12 12M18 6 6 18',
 spark:'M10 3q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9ZM19 2v6m-3-3h6m-3 12v4m-2-2h4',
 bowl:'M2 11h20q-1 9-10 9T2 11Zm2 0q-1-5 4-5 3-6 8 0 4-1 4 5M9 21h6M9 9h.1m3-3h.1',
 coin:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 7l3 4 3-4m-6 4h6m-6 3h6m-3-3v6',
 shield:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6ZM8 12l3 3 5-6',
 photo:'M3 4h18v16H3ZM3 17l6-6 4 4 3-3 5 5M16 8h.1'
}
export const icon=name=>'<i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg></i>'
document.querySelectorAll('[data-i]').forEach(i=>i.outerHTML=icon(i.dataset.i))
