import {
  Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxLabel,
  ComboboxList, ComboboxTrigger,
} from '@ui-sdk/react/combobox';
import municipalities from './municipios-ibge.json';

const citiesByState = new Map(Object.entries(municipalities).map(([uf, state]) => [`${state.name} (${uf})`, state.cities]));
export const states = [...citiesByState.keys()];
const empty: string[] = [];
export const citiesFor = (state: string) => citiesByState.get(state) ?? empty;

const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const contains = (item: string, query: string) => normalize(item).includes(normalize(query.trim()));

export function SearchFilter({label, value, onChange, items, disabled, allowCustomValue}: {
  label: string; value: string; onChange: (value: string) => void;
  items: string[]; disabled?: boolean; allowCustomValue?: boolean;
}) {
  return <Combobox items={items} value={value || null} onValueChange={item => onChange(item ?? '')}
    filter={(item, query) => contains(item.label ?? item.value, query)}
    autoHighlight allowCustomValue={allowCustomValue} disabled={disabled}>
    <ComboboxLabel>{label}</ComboboxLabel>
    <div className="search-filter">
      <ComboboxInput placeholder={disabled ? 'Selecione o estado primeiro' : 'Digite para filtrar…'} />
      <ComboboxTrigger type="button" aria-label={`Mostrar opções de ${label}`}>▾</ComboboxTrigger>
    </div>
    <ComboboxContent className="search-filter-popup" align="start" sideOffset={4}>
      <ComboboxList />
      <ComboboxEmpty>{allowCustomValue ? 'Pressione Enter para usar o texto digitado.' : 'Nenhuma opção encontrada.'}</ComboboxEmpty>
    </ComboboxContent>
  </Combobox>;
}
