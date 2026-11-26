(function () {
  "use strict";
  const {courseLab, tab, tool, tree, field, number, dialog, point} = window.BIM_LABS;
  const register = courseLab({});

  register({
    id: "ifc-storey",
    source: "bonsai",
    product: "Bonsai",
    family: "viewer",
    scene: "properties",
    file: "Корпус_A.ifc",
    course: "bim",
    related: ["bim-01","bim-04"],
    title: "Проверить принадлежность двери этажу в IFC",
    brief: "В приёмочной модели дверь Д-12 визуально стоит на первом этаже. Проверьте её пространственную принадлежность в дереве IFC.",
    steps: [
      tree("Какой корень открыть для просмотра этажей?", "IfcBuilding · Корпус А", "IfcProjectLibrary|IfcMaterial", "Этажи входят в пространственную структуру здания."),
      tree("Где искать дверь по ведомости этажа?", "IfcBuildingStorey · Этаж 1", "IfcSite|IfcBuildingStorey · Кровля", "Раскройте именно требуемый этаж."),
      point("Выберите проверяемый проём.", "Дверь Д-12", [56,52], "Колонна", [26,50], "Выделение связывает элемент дерева с геометрией."),
      field("IFC Class", "Чем подтверждается класс выбранного объекта?", "IfcDoor", "IfcOpeningElement|IfcWall", "Полотно двери и проём для него — разные объекты IFC.")
    ],
    result: "Д-12 классифицирована как IfcDoor и находится в контейнере «Этаж 1».",
    nearMiss: "Дверь видна на нужной высоте, но относится к другому этажу.",
    diagnosis: "Положение по Z и отношение пространственного содержания проверяют независимо.",
    transfer: ["У двери может быть правильная геометрия при ошибочном пространственном контейнере.",true,"Ошибку можно установить по структуре IFC."]
  });

  register({
    id: "docs-compare",
    source: "docs",
    product: "Autodesk Docs",
    family: "files",
    scene: "revision",
    file: "АР-101.pdf",
    course: "bim",
    related: ["bim-02","sw-03"],
    title: "Найти перемещение проёма между двумя выдачами",
    brief: "В хранилище есть версии V1, V2 и V3 одного плана. Проверьте, куда сдвинулся проём между двумя последними выдачами.",
    steps: [
      tab("В каком разделе лежат версии проектного документа?", "Files", "Issues|Members", "История версий привязана к самому файлу."),
      tree("Какой план открыть в просмотрщике?", "АР-101.pdf", "АР-201.pdf|КР-101.pdf", "Номера листов соседних комплектов могут совпадать."),
      tool("Как наложить версии для сравнения?", "Compare", "Measure|Download", "Сравнение выделяет исчезнувшую и новую геометрию."),
      field("Versions", "Какая пара соответствует двум последним выдачам?", "V2 → V3", "V1 → V3|V1 → V2", "В сравнении V2/V3 проём сместился вправо на одну координатную риску.")
    ],
    result: "На одном листе показаны старая и новая позиции проёма V2/V3.",
    nearMiss: "Сравнили V1 с V3 и приписали все различия последней выдаче.",
    diagnosis: "В таком сравнении смешаны изменения двух выпусков.",
    transfer: ["Отсутствие изменения на одном листе не доказывает совпадения всего комплекта.",true,"Сравнение здесь ограничено двумя версиями одного файла."]
  });

  register({
    id: "issue-owner",
    source: "issue",
    product: "Autodesk Docs",
    family: "files",
    scene: "issue",
    file: "Координация · Issues",
    course: "manager",
    related: ["mn-10","bim-05"],
    title: "Передать замечание по балке ответственному",
    brief: "На листе А101 нужно зафиксировать место пересечения В-04 с Б-17 и поручить проверку специалисту ОВ.",
    steps: [
      tool("Какой инструмент создаёт замечание?", "Issues", "Measure|Sheets", "Замечание хранит ответственного и привязку к контексту."),
      tool("Как начать отдельную карточку?", "Create issue", "Filter|Export", "Создаётся запись, которую можно отследить."),
      point("Где поставить метку замечания?", "Узел Б-17 / В-04", [55,51], "Штамп листа", [78,76], "Метка привязана к месту проверки на листе."),
      field("Assigned to", "Кто разбирает трассировку вентиляции по условию?", "Инженер ОВ", "Архивариус|Геодезист", "В учебном процессе исполнитель ОВ готовит вариант решения для согласования.")
    ],
    result: "Замечание содержит место узла и назначено инженеру ОВ.",
    nearMiss: "Назначен исполнитель, но метка указывает на штамп листа.",
    diagnosis: "Один правильный реквизит не исправляет ошибочную привязку к месту.",
    transfer: ["Создание замечания ещё не подтверждает устранение пересечения.",true,"Для закрытия потребуется проверка изменённой модели."]
  });

  register({
    id: "docs-review",
    source: "review",
    product: "Autodesk Docs",
    family: "files",
    scene: "review",
    file: "Комплект 07",
    course: "manager",
    related: "mn-09",
    title: "Вернуть конкретный лист на исправление",
    brief: "Вы завершаете учебное согласование двух листов. А101 соответствует заданию, на А102 пропущен размер проёма.",
    steps: [
      tab("Как открыть назначенные вам согласования?", "Reviews", "Files|Members", "В Reviews видны процесс и роль текущего участника."),
      tree("Какой комплект относится к этой проверке?", "Комплект 07", "Архив 06|Черновики", "Решение должно относиться к правильной версии комплекта."),
      field("А101 · результат", "Как проголосовать по проверенному листу А101?", "Approved", "Rejected", "У листа А101 в условии нет замечаний."),
      field("А102 · результат", "Какой результат нужен для листа без размера?", "Rejected", "Approved", "Для А102 требуется исправление и объяснение, какой размер добавить."),
      tool("Чем передать решения текущего этапа?", "Submit", "Cancel|Download", "У двух файлов сохранены разные результаты проверки.")
    ],
    result: "А101 принят, А102 возвращён с замечанием о размере.",
    nearMiss: "Оба файла приняты по общему впечатлению от комплекта.",
    diagnosis: "Решение на финальном этапе фиксируют по результатам проверки каждого файла.",
    transfer: ["Если замечание относится к А102, оно само делает А101 ошибочным.",false,"Оценивается содержание каждого документа."]
  });

  register({
    id: "en-viewpoint",
    source: "viewpoint",
    product: "Navisworks Manage",
    family: "navis",
    scene: "viewpoint",
    file: "Coordination.nwf",
    course: "english",
    related: ["en-03","navis-06"],
    title: "Выполнить просьбу «Save a viewpoint»",
    brief: "Коллега пишет: “Save a viewpoint of the beam and duct. Call it B17 east.” Камера уже смотрит на пересечение. Выполните просьбу в английском интерфейсе.",
    steps: [
      tab("Which tab contains camera and viewpoint tools?", "Viewpoint", "Output|Animation", "Viewpoint означает «точка обзора»."),
      tool("Which command stores the current camera position?", "Save Viewpoint", "Export Image|Pan", "Save Viewpoint запоминает положение камеры в проекте."),
      field("Name", "Which name did the coordinator request?", "B17 east", "Level 2 west|New animation", "Имя B17 east связывает ракурс с узлом из письма."),
      tree("Что выбрать в Saved Viewpoints для возврата к ракурсу?", "B17 east", "Default|Front", "Выбор сохранённой точки возвращает камеру к узлу.")
    ],
    result: "В Saved Viewpoints появилась точка B17 east с нужным ракурсом.",
    nearMiss: "Коллеге передали изображение без сохранённой точки.",
    diagnosis: "Картинка не даёт выбрать точку в дереве Navisworks.",
    transfer: ["“Rename the viewpoint” означает изменить имя, а не повернуть камеру.",true,"Rename относится к названию объекта."]
  });

  register({
    id: "en-property",
    source: "properties",
    product: "Navisworks Manage",
    family: "navis",
    scene: "properties",
    file: "Services.nwc",
    course: "english",
    related: "en-01",
    title: "Прочитать запрос «Check the element ID»",
    brief: "В письме: “Select the beam and report its element ID, not its type.” В учебном NWC у балки в категории Element есть поле Id.",
    steps: [
      point("Select the beam in the model.", "Beam B-17", [52,51], "Duct D-04", [72,61], "Beam — балка; duct — воздуховод."),
      tool("Which window displays the selected object's data?", "Properties", "Timeliner|Clash Detective", "Properties означает «Свойства»."),
      tab("Which property category is specified for this export?", "Element", "Material|Transform", "Названия групп зависят от источника NWC."),
      field("Element", "Which value should you report?", "Id · 4817", "Type · IPE 300|Category · Beams", "Id определяет экземпляр внутри исходной модели.")
    ],
    result: "Для балки B-17 получен Element Id 4817.",
    nearMiss: "Вместо идентификатора передан профиль IPE 300.",
    diagnosis: "Один профиль может встречаться у множества балок.",
    transfer: ["“Element ID” и “type name” взаимозаменяемы при передаче замечания.",false,"Имя типа не определяет конкретный экземпляр."]
  });

  register({
    id: "dynamo-point",
    source: "dynamo",
    product: "Dynamo",
    family: "graph",
    scene: "graph",
    file: "Контроль точки.dyn",
    course: "manager",
    related: "mn-11",
    title: "Передвинуть контрольную точку числом",
    brief: "В учебном графе Point.ByCoordinates уже создан. Его входы Y и Z равны нулю. Подключите числовой узел к X и получите точку с X = 6.",
    steps: [
      tree("Где удобнее найти узел по имени?", "Library · Search", "Workspace settings|Package Manager", "Поиск библиотеки находит узлы, доступные в текущем окружении."),
      tool("Какой узел даёт числовой ползунок?", "Number Slider", "Boolean|String", "Выход слайдера можно подать на числовой вход."),
      field("Point.ByCoordinates", "К какому порту подключить выход?", "x", "y|z", "Смена входа изменит другую координату той же точки."),
      number("Number Slider", "Введите X в учебных единицах.", 6, "ед.", "В режиме Automatic пересчёт перемещает предпросмотр точки до X = 6.")
    ],
    result: "В предпросмотре точка имеет координаты (6, 0, 0).",
    nearMiss: "У точки получилось (0, 6, 0).",
    diagnosis: "Проверьте, к какому входу Point.ByCoordinates проведено соединение.",
    transfer: ["Сам предпросмотр точки в Dynamo обязательно создаёт постоянный элемент Revit.",false,"Для записи изменяемого элемента в модель требуется соответствующая операция."]
  });
})();
