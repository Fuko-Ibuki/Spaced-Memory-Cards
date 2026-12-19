export function createInitialAppState(windowRef = globalThis.window) {
  return {
    view:'load', deck:null, localDecks:[], settings:null, progress:null, srs:{}, session:null,
    lastReport:null, statsFilterDeck:'all', recordDetailId:null, browseScope:'all', browseBackView:'setup',
    browseChapters:[], browseScrollByScope:{}, previewAnnotationEditors:{}, restorePreviewAnnotationFocus:'',
    formatGuideOpen:false, setupCollapse:{range:false,answer:false,advanced:false}, notesPackage:null,
    notesScrollY:0, notesReadingState:{sourceName:'all',cardId:''}, notesTocReturnY:0,
    notesTocCollapsed:Boolean(windowRef?.matchMedia?.('(max-width:760px)').matches),
    notesTocFavoritesOnly:false, notesCalendarFocusKey:'', notesBookmarks:new Set(), notesHighlights:{},
    notesHighlightMode:false, notesHighlightCardId:'', notesImageZoom:{},
    notesFilter:{subject:'all',type:'all',bookmarked:false,search:''}
  };
}
