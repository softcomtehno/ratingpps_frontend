// Как называются подразделения и их руководители: в университете — институты и
// директора, в колледже — отделения и заведующие. Тип приходит с организацией.
const UNIVERSITY = {
  Unit: 'Институт',
  unit: 'институт',
  unitGen: 'института',
  Units: 'Институты',
  unitsGen: 'институтов',
  newUnit: 'Новый институт',
  myUnit: 'Мой институт',
  chooseUnit: 'Выберите институт',
  addOneUnit: 'Добавьте хотя бы один институт.',
  noUnitsYet: 'Институтов пока нет',
  headAcc: 'директора',
  Head: 'Директор',
  headOfUnit: 'Директор института',
  Heads: 'Директора',
  headsOfUnits: 'Директора институтов',
  headCabinet: 'Кабинет директора',
  headPanel: 'Панель директора',
  headAdded: 'Директор успешно добавлен!',
};

const COLLEGE = {
  Unit: 'Отделение',
  unit: 'отделение',
  unitGen: 'отделения',
  Units: 'Отделения',
  unitsGen: 'отделений',
  newUnit: 'Новое отделение',
  myUnit: 'Моё отделение',
  chooseUnit: 'Выберите отделение',
  addOneUnit: 'Добавьте хотя бы одно отделение.',
  noUnitsYet: 'Отделений пока нет',
  headAcc: 'зав. отделением',
  Head: 'Зав. отделением',
  headOfUnit: 'Зав. отделением',
  Heads: 'Заведующие отделениями',
  headsOfUnits: 'Заведующие отделениями',
  headCabinet: 'Кабинет зав. отделением',
  headPanel: 'Панель зав. отделением',
  headAdded: 'Зав. отделением успешно добавлен!',
};

// Пока организация не выбрана или в списке они разные.
const MIXED = Object.fromEntries(
  Object.keys(UNIVERSITY).map((key) => [key, `${UNIVERSITY[key]} / ${COLLEGE[key]}`])
);
Object.assign(MIXED, {
  Unit: 'Институт / отделение',
  addOneUnit: 'Добавьте хотя бы одно место работы.',
  headAdded: 'Руководитель успешно добавлен!',
});

export function unitTerms(type) {
  if (type === 'university') return UNIVERSITY;
  if (type === 'college') return COLLEGE;
  return MIXED;
}
