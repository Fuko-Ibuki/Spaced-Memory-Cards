export function noteArticleMatchesQuestion(article, question) {
  if (!article || !question) return false;
  return Boolean((article.questionId && (String(question.uid) === String(article.questionId) || String(question.rawId) === String(article.questionId))) ||
    String(question.uid) === String(article.id) || String(question.rawId) === String(article.id) || question.question === article.title);
}

export function mergeNoteArticles(existingPackage, incomingPackage) {
  const existingSections = existingPackage?.sections || [];
  const seen = new Set(existingSections.flatMap((section) => (section.articles || []).map((article) => `${article.questionId || article.id}|${article.title}|${article.body}`)));
  const freshSections = (incomingPackage.sections || []).map((section) => ({
    ...section,
    sourceTimestamp: incomingPackage.importedAt,
    sourceName: incomingPackage.sourceName,
    sourceSubject: incomingPackage.subject || '',
    sourceKey: incomingPackage.sourceKey,
    sourceLabel: incomingPackage.sourceLabel,
    articles: (section.articles || []).filter((article) => {
      const key = `${article.questionId || article.id}|${article.title}|${article.body}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
  })).filter((section) => section.articles.length);
  const freshCount = freshSections.reduce((count, section) => count + section.articles.length, 0);
  if (!existingPackage) return { package: { ...incomingPackage, sourceNames: [incomingPackage.sourceName], sections: freshSections }, added: freshCount };
  const sourceNames = [...(existingPackage.sourceNames || String(existingPackage.sourceName || '').split(', ').filter(Boolean)), incomingPackage.sourceName].filter((value, index, list) => value && list.indexOf(value) === index);
  const legacySections = existingSections.map((section) => {
    const sourceName = section.sourceName || existingPackage.sourceName?.split(', ')[0] || '';
    const sourceSubject = section.sourceSubject || existingPackage.subject || '';
    const sourceLabel = section.sourceLabel || String(sourceSubject).trim() || sourceName.replace(/\.html?$/i, '');
    const sourceKey = section.sourceKey || (String(sourceSubject).trim() ? `subject:${String(sourceSubject).trim()}` : `file:${sourceLabel}`);
    return { ...section, sourceName, sourceSubject, sourceLabel, sourceKey, sourceTimestamp: section.sourceTimestamp || existingPackage.importedAt || 0 };
  });
  const merged = {
    ...existingPackage,
    subject: existingPackage.subject || incomingPackage.subject,
    deckId: existingPackage.deckId || incomingPackage.deckId,
    sourceName: sourceNames.join(', '), sourceNames,
    originalSources: Object.assign({}, existingPackage.originalSources || {}, incomingPackage.originalSources || {}),
    importedAt: incomingPackage.mergeTimestamp ?? Date.now(),
    sections: [...legacySections, ...freshSections].sort((a, b) => (a.sourceTimestamp || 0) - (b.sourceTimestamp || 0)),
    totalArticles: (existingPackage.totalArticles || 0) + freshCount
  };
  return { package: merged, added: freshCount };
}
