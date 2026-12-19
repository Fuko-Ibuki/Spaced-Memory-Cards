export function noteArticleMatchesQuestion(article, question) {
  if (!article || !question) return false;
  const matchesId = (questionId, articleId) => questionId != null && questionId !== ''
    && articleId != null && articleId !== '' && String(questionId) === String(articleId);
  return Boolean(
    matchesId(question.uid, article.questionId) || matchesId(question.rawId, article.questionId)
    || matchesId(question.uid, article.id) || matchesId(question.rawId, article.id)
    || (typeof question.question === 'string' && typeof article.title === 'string' && question.question === article.title)
  );
}

export function mergeNoteArticles(existingPackage, incomingPackage) {
  if (!incomingPackage || typeof incomingPackage !== 'object' || Array.isArray(incomingPackage)) {
    return { package: existingPackage || null, added: 0 };
  }
  const sectionsOf = (value) => Array.isArray(value?.sections)
    ? value.sections.filter((section) => section && typeof section === 'object' && !Array.isArray(section))
    : [];
  const articlesOf = (section) => Array.isArray(section?.articles)
    ? section.articles.filter((article) => article && typeof article === 'object' && !Array.isArray(article))
    : [];
  const articleKey = (article) => JSON.stringify([
    article.questionId ?? article.id ?? '', article.title ?? '', article.body ?? ''
  ]);
  const existingSections = sectionsOf(existingPackage);
  const seen = new Set(existingSections.flatMap((section) => articlesOf(section).map(articleKey)));
  const freshSections = sectionsOf(incomingPackage).map((section) => ({
    ...section,
    sourceTimestamp: incomingPackage.importedAt,
    sourceName: incomingPackage.sourceName,
    sourceSubject: incomingPackage.subject || '',
    sourceKey: incomingPackage.sourceKey,
    sourceLabel: incomingPackage.sourceLabel,
    articles: articlesOf(section).filter((article) => {
      const key = articleKey(article);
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
