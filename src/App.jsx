import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import "./App.css";
import { audioMaps, categories } from "./content.js";

const AUDIO_PLAYBACK_RATE = 0.85;
const SPEECH_SYNTHESIS_RATE = 0.78;

function shuffleArray(array) {
  return [...array].sort(() => Math.random() - 0.5);
}

function getInstructionSeparator(title, index) {
  if (title === "Вариант 1.1") {
    if (index === 3 || index === 7) return "⇒";
    if (index === 4) return ":";
    return "→";
  }

  if (title === "Вариант 2.1") {
    return index >= 1 && index <= 3 ? "→" : "⇒";
  }

  if (title === "Вариант 3.1") {
    return index === 2 ? "⇒" : "→";
  }

  return "→";
}

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [level, setLevel] = useState(null);

  const [exerciseWords, setExerciseWords] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [finished, setFinished] = useState(false);

  const [activeWord, setActiveWord] = useState(null);
  const [selectedWord, setSelectedWord] = useState(null);

  const [wrongLetterIndex, setWrongLetterIndex] = useState(null);
  const [matchedIds, setMatchedIds] = useState([]);
  const [wrongPairImageId, setWrongPairImageId] = useState(null);
  const [matchedWordIds, setMatchedWordIds] = useState([]);
  const [wrongLevel2ImageId, setWrongLevel2ImageId] = useState(null);
  const [wrongLevel2WordId, setWrongLevel2WordId] = useState(null);
  const [answer, setAnswer] = useState([]);
  const [usedLetterIndexes, setUsedLetterIndexes] = useState([]);
  const [imageOptions, setImageOptions] = useState([]);

  const audioRef = useRef(null);
  const timeoutIdsRef = useRef([]);

  const currentItem = exerciseWords[currentIndex];

  useEffect(() => {
    return () => {
      timeoutIdsRef.current.forEach((timeoutId) => window.clearTimeout(timeoutId));
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      window.speechSynthesis?.cancel();
    };
  }, []);

  const letterOptions = useMemo(() => {
    if (!currentItem) return [];
    return shuffleArray(
      currentItem.word.split("").map((letter, index) => ({
        letter,
        originalIndex: index,
        id: `${letter}-${index}`,
      }))
    );
  }, [currentItem]);

  function schedule(callback, delay) {
    const timeoutId = window.setTimeout(() => {
      timeoutIdsRef.current = timeoutIdsRef.current.filter((id) => id !== timeoutId);
      callback();
    }, delay);

    timeoutIdsRef.current.push(timeoutId);
  }

  function clearScheduledWork() {
    timeoutIdsRef.current.forEach((timeoutId) => window.clearTimeout(timeoutId));
    timeoutIdsRef.current = [];
  }

  function stopAudio() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }

    window.speechSynthesis?.cancel();
  }

  function speakWithSynthesizer(word) {
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = "ru-RU";
    utterance.rate = SPEECH_SYNTHESIS_RATE;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  function speak(wordItem, category) {
    const audioSrc = audioMaps[category?.id]?.[wordItem.id];
    stopAudio();

    if (!audioSrc) {
      speakWithSynthesizer(wordItem.word);
      return;
    }

    const audio = new Audio(audioSrc);
    audio.playbackRate = AUDIO_PLAYBACK_RATE;
    audioRef.current = audio;
    audio.play().catch(() => {
      if (audioRef.current === audio) {
        audioRef.current = null;
      }
      speakWithSynthesizer(wordItem.word);
    });
  }

  function resetExerciseState() {
    clearScheduledWork();
    stopAudio();
    setActiveWord(null);
    setSelectedWord(null);
    setWrongLetterIndex(null);
    setAnswer([]);
    setUsedLetterIndexes([]);
    setMatchedIds([]);
    setWrongPairImageId(null);
    setMatchedWordIds([]);
    setWrongLevel2ImageId(null);
    setWrongLevel2WordId(null);
  }

  function startExercise(category, levelValue) {
    resetExerciseState();
    setSelectedCategory(category);
    setLevel(levelValue);
    setExerciseWords(shuffleArray(category.words));
    setImageOptions(shuffleArray(category.words));
    setCurrentIndex(0);
    setFinished(false);
  }

  function chooseCategory(category) {
    clearScheduledWork();
    stopAudio();
    setSelectedCategory(category);
    setLevel(null);
    setFinished(false);
    setImageOptions([]);
  }

  function backToCategories() {
    resetExerciseState();
    setSelectedCategory(null);
    setLevel(null);
    setExerciseWords([]);
    setImageOptions([]);
    setCurrentIndex(0);
    setFinished(false);
  }

  function backToLevels() {
    resetExerciseState();
    setLevel(null);
    setExerciseWords([]);
    setImageOptions([]);
    setCurrentIndex(0);
    setFinished(false);
  }

  function goNext() {
    clearScheduledWork();
    setActiveWord(null);
    setSelectedWord(null);
    setWrongLetterIndex(null);
    setAnswer([]);
    setUsedLetterIndexes([]);

    if (currentIndex + 1 >= exerciseWords.length) {
      setFinished(true);
      return;
    }

    setCurrentIndex(currentIndex + 1);
  }

  function repeatExercise() {
    if (!selectedCategory || !level) return;

    resetExerciseState();
    setExerciseWords(shuffleArray(selectedCategory.words));
    setImageOptions(shuffleArray(selectedCategory.words));
    setCurrentIndex(0);
    setFinished(false);
  }

  function checkLevel2Pair(imageItem) {
    if (!selectedWord) return;
    if (matchedWordIds.includes(imageItem.id)) return;

    if (imageItem.id === selectedWord.id) {
      setMatchedWordIds((currentMatchedIds) => {
        const nextMatchedIds = [...currentMatchedIds, imageItem.id];
        if (nextMatchedIds.length >= exerciseWords.length) {
          schedule(() => setFinished(true), 500);
        }
        return nextMatchedIds;
      });
      setImageOptions(shuffleArray(selectedCategory.words));
      setSelectedWord(null);
      return;
    }

    setWrongLevel2ImageId(imageItem.id);
    setWrongLevel2WordId(selectedWord.id);
    setSelectedWord(null);

    schedule(() => {
      setWrongLevel2ImageId(null);
      setWrongLevel2WordId(null);
    }, 5000);
  }

  function checkLevel1Pair(imageItem) {
    if (!activeWord) return;
    if (matchedIds.includes(imageItem.id)) return;

    if (imageItem.id === activeWord.id) {
      setMatchedIds((currentMatchedIds) => {
        const nextMatchedIds = [...currentMatchedIds, imageItem.id];
        if (nextMatchedIds.length >= exerciseWords.length) {
          schedule(() => setFinished(true), 500);
        }
        return nextMatchedIds;
      });
      setActiveWord(null);
      return;
    }

    setWrongPairImageId(imageItem.id);
    setActiveWord(null);

    schedule(() => {
      setWrongPairImageId(null);
    }, 5000);
  }

  function addLetter(option, index) {
    if (!currentItem) return;
    if (usedLetterIndexes.includes(index)) return;

    const nextLetter = currentItem.word[answer.length];

    if (option.letter !== nextLetter) {
      setWrongLetterIndex(index);
      schedule(() => setWrongLetterIndex(null), 600);
      return;
    }

    const newAnswer = [...answer, option.letter];
    setAnswer(newAnswer);
    setUsedLetterIndexes([...usedLetterIndexes, index]);

    if (newAnswer.join("") === currentItem.word) {
      schedule(goNext, 700);
    }
  }

  function renderLevelInstruction(ariaLabel, title, steps) {
    return (
      <div className="level-instruction" aria-label={ariaLabel}>
        <span className="level-instruction-title">{title}</span>
        <div className="level-instruction-flow">
          {steps.map((step, index) => (
            <Fragment key={`${step}-${index}`}>
              {index > 0 && <b aria-hidden="true">{getInstructionSeparator(title, index)}</b>}
              <span>{step}</span>
            </Fragment>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      {!selectedCategory && (
        <>
          <header className="home-hero">
            <span className="hero-badge">Для пациентов с афазией</span>
            <h1 className="brand-title">Афазия Тренер</h1>
            <p className="brand-subtitle">
              Онлайн-тренажёр по восстановлению номинативной функции речи
            </p>
          </header>

          <section className="category-intro" aria-labelledby="category-title">
            <h2 id="category-title">Выберите категорию для тренировки</h2>
            <p>Занимайтесь ежедневно и улучшайте свою речь</p>
          </section>

          <div className="categories">
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                className="category-card"
                onClick={() => chooseCategory(category)}
              >
                <img src={category.icon} alt="" aria-hidden="true" className="category-icon" />
                <span>{category.name}</span>
              </button>
            ))}
          </div>

          <section className="training-overview" aria-labelledby="training-overview-title">
            <div className="training-overview-header">
              <span className="section-kicker">Как проходит тренировка</span>
              <h2 id="training-overview-title">Три уровня — от узнавания к самостоятельному ответу</h2>
              <p>
                Выберите знакомую тему и выполняйте задания в удобном темпе. Каждый режим
                по-разному связывает звучание, написание и изображение слова.
              </p>
            </div>

            <dl className="training-stats" aria-label="Содержание тренажёра">
              <div>
                <dt>8</dt>
                <dd>тематических категорий</dd>
              </div>
              <div>
                <dt>80</dt>
                <dd>слов с изображениями</dd>
              </div>
              <div>
                <dt>3</dt>
                <dd>режима упражнений</dd>
              </div>
            </dl>

            <div className="training-steps">
              <article className="training-step-card">
                <span className="training-step-number" aria-hidden="true">01</span>
                <h3>Слушай и выбирай</h3>
                <p>Прослушайте слово и найдите соответствующее изображение.</p>
              </article>

              <article className="training-step-card">
                <span className="training-step-number" aria-hidden="true">02</span>
                <h3>Слово и картинка</h3>
                <p>Соотнесите написанное слово с подходящим изображением.</p>
              </article>

              <article className="training-step-card">
                <span className="training-step-number" aria-hidden="true">03</span>
                <h3>Собери слово</h3>
                <p>Восстановите слово по картинке из предложенного набора букв.</p>
              </article>
            </div>
          </section>

          <section className="about" aria-labelledby="about-title">
            <div className="about-header">
              <span className="about-kicker">О проекте</span>
              <h2 id="about-title">Тренажёр для регулярной речевой практики</h2>
              <p>
                Интерактивные упражнения помогают связывать слово, звук и изображение
                в спокойном темпе, который подходит для ежедневных занятий.
              </p>
            </div>

            <div className="about-grid">
              <article className="about-card">
                <span className="about-card-label">Логопедическая часть</span>
                <h3>Речевой материал</h3>
                <p>Подбор категорий, слов и структуры упражнений для тренировки называния.</p>
                <strong>Соколова Алина Сергеевна — логопед</strong>
              </article>

              <article className="about-card">
                <span className="about-card-label">Техническая реализация</span>
                <h3>Интерфейс и упражнения</h3>
                <p>
                  Разработка понятной навигации, интерактивных уровней и визуальной обратной
                  связи.
                </p>
                <strong>Виктор Нагорный — разработчик веб-приложений и цифровых сервисов</strong>
              </article>
            </div>
          </section>

          <footer className="site-footer">
            <p className="site-footer-note">
              Образовательный проект. Не является медицинским изделием и не заменяет
              консультацию специалиста.
            </p>
            <p>
              Речевой материал — Соколова Алина Сергеевна · Разработка — Виктор Нагорный
            </p>
          </footer>
        </>
      )}

      {selectedCategory && !level && (
        <div className="levels category-screen">
          <button className="back-btn level-back" onClick={backToCategories}>
            ← Назад
          </button>

          <div className="category-header">
            <img
              src={selectedCategory.icon}
              alt=""
              aria-hidden="true"
              className="selected-category-icon"
            />

            <div>
              <h2>{selectedCategory.name}</h2>
              <p>
                Выберите режим тренировки. В категории доступно{" "}
                <b>{selectedCategory.words.length}</b> слов.
              </p>
            </div>
          </div>

          <div className="level-buttons">
            <button onClick={() => startExercise(selectedCategory, 1)}>
              Уровень 1 — слушай и выбирай
            </button>

            <button onClick={() => startExercise(selectedCategory, 2)}>
              Уровень 2 — слово и картинка
            </button>

            <button onClick={() => startExercise(selectedCategory, 3)}>
              Уровень 3 — собери слово
            </button>
          </div>
        </div>
      )}

      {finished && (
        <div className="game">
          <h2>Упражнение завершено</h2>
          <p>Все слова в категории пройдены.</p>

          <button className="sound-btn" onClick={repeatExercise}>
            Повторить ещё раз
          </button>

          <button className="back-btn" onClick={backToLevels}>
            Выбрать другой уровень
          </button>

          <button className="back-btn" onClick={backToCategories}>
            К категориям
          </button>
        </div>
      )}

      {selectedCategory && level === 1 && !finished && (
        <div className="game level-one">
          <button className="back-btn" onClick={backToLevels}>
            ← Назад
          </button>

          <h2>Уровень 1</h2>
          <p>Слева нажми звук, справа выбери подходящую картинку.</p>

          <div className="progress">
            Соединено {matchedIds.length} из {exerciseWords.length}
          </div>

          <div className="match-layout">
            <div className="left-column">
              {exerciseWords.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Прослушать слово ${item.word}`}
                  className={
                    matchedIds.includes(item.id)
                      ? "match-btn sound-matched"
                      : activeWord?.id === item.id
                        ? "match-btn active"
                        : "match-btn"
                  }
                  onClick={() => {
                    if (!matchedIds.includes(item.id)) {
                      setActiveWord(item);
                    }
                    speak(item, selectedCategory);
                  }}
                >
                  🔊
                </button>
              ))}
            </div>

            <div className="right-column">
              {imageOptions.map((item) => (
                <button
                  key={item.id}
                  disabled={matchedIds.includes(item.id)}
                  className={
                    matchedIds.includes(item.id)
                      ? "word-card matched"
                      : wrongPairImageId === item.id
                        ? "word-card wrong"
                        : "word-card"
                  }
                  onClick={() => checkLevel1Pair(item)}
                >
                  <img src={item.image} alt={item.word} />
                </button>
              ))}
            </div>
          </div>

          {renderLevelInstruction("Дополнительная инструкция к уровню 1", "Вариант 1.1", [
            "Нажми 3 звука подряд",
            "запомни порядок",
            "повтори в той же последовательности",
            "ПРОВЕРКА",
            "назови первое слово",
            "нажми соответствующий звук",
            "найди картинку",
            "Проделай то же самое с остальными словами",
          ])}
        </div>
      )}

      {selectedCategory && level === 2 && !finished && (
        <div className="game level-two">
          <button className="back-btn" onClick={backToLevels}>
            ← Назад
          </button>

          <h2>Уровень 2</h2>
          <p>Слева выбери слово, справа выбери подходящую картинку.</p>

          <div className="progress">
            Соединено {matchedWordIds.length} из {exerciseWords.length}
          </div>

          <div className="match-layout">
            <div className="left-column">
              {exerciseWords.map((item) => (
                <button
                  key={item.id}
                  disabled={matchedWordIds.includes(item.id)}
                  className={
                    matchedWordIds.includes(item.id)
                      ? "match-btn matched"
                      : selectedWord?.id === item.id
                        ? "match-btn active"
                        : wrongLevel2WordId === item.id
                          ? "match-btn wrong"
                          : "match-btn"
                  }
                  onClick={() => {
                    if (matchedWordIds.includes(item.id)) return;
                    setSelectedWord(item);
                  }}
                >
                  {item.word}
                </button>
              ))}
            </div>

            <div className="right-column">
              {imageOptions.map((item) => (
                <button
                  key={item.id}
                  disabled={matchedWordIds.includes(item.id)}
                  className={
                    matchedWordIds.includes(item.id)
                      ? "word-card matched"
                      : wrongLevel2ImageId === item.id
                        ? "word-card wrong"
                        : "word-card"
                  }
                  onClick={() => checkLevel2Pair(item)}
                >
                  <img src={item.image} alt={item.word} />
                </button>
              ))}
            </div>
          </div>

          {renderLevelInstruction("Дополнительная инструкция к уровню 2", "Вариант 2.1", [
            "Прочитай 3 слова",
            "запомни",
            "повтори",
            "соотнеси последовательность",
            "Проделай то же самое с остальными словами",
          ])}
        </div>
      )}

      {selectedCategory && level === 3 && currentItem && !finished && (
        <div className="game level-three">
          <button className="back-btn" onClick={backToLevels}>
            ← Назад
          </button>

          <h2>Уровень 3</h2>
          <p>Собери слово по картинке. Без озвучки и без подсказки.</p>

          <div className="progress">
            Слово {currentIndex + 1} из {exerciseWords.length}
          </div>

          <div className="task-image-wrap">
            <img src={currentItem.image} alt="" className="task-image" />
          </div>

          <div className="answer-box">
            {currentItem.word.split("").map((_, index) => (
              <span key={index} className="answer-cell">
                {answer[index] || ""}
              </span>
            ))}
          </div>

          <div className="letters">
            {letterOptions.map((option, index) => (
              <button
                key={option.id}
                disabled={usedLetterIndexes.includes(index)}
                className={
                  wrongLetterIndex === index
                    ? "letter-wrong"
                    : usedLetterIndexes.includes(index)
                      ? "letter-used"
                      : ""
                }
                onClick={() => addLetter(option, index)}
              >
                {option.letter}
              </button>
            ))}
          </div>

          {renderLevelInstruction("Дополнительная инструкция к уровню 3", "Вариант 3.1", [
            "Составь 3 слова",
            "вспомни слова",
            "Проделай то же самое с остальными словами",
          ])}
        </div>
      )}
    </div>
  );
}
