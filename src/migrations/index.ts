import * as migration_20260530_172300 from './20260530_172300';
import * as migration_20260530_180245 from './20260530_180245';
import * as migration_20260530_181436 from './20260530_181436';
import * as migration_20260531_055352 from './20260531_055352';
import * as migration_20260531_123058 from './20260531_123058';
import * as migration_20260531_124711 from './20260531_124711';
import * as migration_20260531_205156 from './20260531_205156';
import * as migration_20260602_061757 from './20260602_061757';
import * as migration_20260603_095107 from './20260603_095107';
import * as migration_20260603_154448 from './20260603_154448';
import * as migration_20260604_051952 from './20260604_051952';
import * as migration_20260610_095221 from './20260610_095221';
import * as migration_20260611_072906 from './20260611_072906';
import * as migration_20260611_080305 from './20260611_080305';
import * as migration_20260613_075900 from './20260613_075900';
import * as migration_20260613_080624 from './20260613_080624';
import * as migration_20260707_082001 from './20260707_082001';
import * as migration_20260707_083415 from './20260707_083415';
import * as migration_20260707_084829 from './20260707_084829';
import * as migration_20260709_115103 from './20260709_115103';
import * as migration_20260712_045305 from './20260712_045305';
import * as migration_20260720_042803 from './20260720_042803';
import * as migration_20260722_200033 from './20260722_200033';
import * as migration_20261013_203150 from './20261013_203150';
import * as migration_20261018_112819 from './20261018_112819';
import * as migration_20261019_104558 from './20261019_104558';
import * as migration_20261019_110702 from './20261019_110702';
import * as migration_20261020_202647 from './20261020_202647';
import * as migration_20261021_071810 from './20261021_071810';
import * as migration_20261022_090000 from './20261022_090000';
import * as migration_20261022_100101 from './20261022_100101';
import * as migration_20261022_232300 from './20261022_232300';
import * as migration_20261023_082446_contact_messages from './20261023_082446_contact_messages';
import * as migration_20261025_022904 from './20261025_022904';
import * as migration_20261025_182000_atelier_operations from './20261025_182000_atelier_operations';
import * as migration_20261025_190000_atelier_compatibility_pricing from './20261025_190000_atelier_compatibility_pricing';
import * as migration_20261025_191056 from './20261025_191056';
import * as migration_20261026_080713 from './20261026_080713';
import * as migration_20261026_090305 from './20261026_090305';
import * as migration_20261026_095218 from './20261026_095218';
import * as migration_20261026_163141_add_ship_specialisations from './20261026_163141_add_ship_specialisations';
import * as migration_20261028_182034 from './20261028_182034';
import * as migration_20261029_000001_remove_ship_model_name_unique from './20261029_000001_remove_ship_model_name_unique';
import * as migration_20261029_120000_group_shop_policy from './20261029_120000_group_shop_policy';
import * as migration_20261102_120000_add_special_skill_modifier from './20261102_120000_add_special_skill_modifier';
import * as migration_20261102_140000_atelier_custom_sale_model_names from './20261102_140000_atelier_custom_sale_model_names';
import * as migration_20261102_150000_character_notes from './20261102_150000_character_notes';
import * as migration_20261103_100000_shop_policy_presets from './20261103_100000_shop_policy_presets';
import * as migration_20261107_120000_character_type from './20261107_120000_character_type';
import * as migration_20261116_120000_grenadier from './20261116_120000_grenadier';
import * as migration_20261117_180000_atelier_dice_keep_add from './20261117_180000_atelier_dice_keep_add';
import * as migration_20261209_094505_enemy_generator from './20261209_094505_enemy_generator';
import * as migration_20261209_113800_enemy_profile_shield_from_armor from './20261209_113800_enemy_profile_shield_from_armor';
import * as migration_20261214_130748_enemy_weapon_filter_local_ammo from './20261214_130748_enemy_weapon_filter_local_ammo';
import * as migration_20261223_025700_rules_devlogs from './20261223_025700_rules_devlogs';

export const migrations = [
  {
    up: migration_20260530_172300.up,
    down: migration_20260530_172300.down,
    name: '20260530_172300',
  },
  {
    up: migration_20260530_180245.up,
    down: migration_20260530_180245.down,
    name: '20260530_180245',
  },
  {
    up: migration_20260530_181436.up,
    down: migration_20260530_181436.down,
    name: '20260530_181436',
  },
  {
    up: migration_20260531_055352.up,
    down: migration_20260531_055352.down,
    name: '20260531_055352',
  },
  {
    up: migration_20260531_123058.up,
    down: migration_20260531_123058.down,
    name: '20260531_123058',
  },
  {
    up: migration_20260531_124711.up,
    down: migration_20260531_124711.down,
    name: '20260531_124711',
  },
  {
    up: migration_20260531_205156.up,
    down: migration_20260531_205156.down,
    name: '20260531_205156',
  },
  {
    up: migration_20260602_061757.up,
    down: migration_20260602_061757.down,
    name: '20260602_061757',
  },
  {
    up: migration_20260603_095107.up,
    down: migration_20260603_095107.down,
    name: '20260603_095107',
  },
  {
    up: migration_20260603_154448.up,
    down: migration_20260603_154448.down,
    name: '20260603_154448',
  },
  {
    up: migration_20260604_051952.up,
    down: migration_20260604_051952.down,
    name: '20260604_051952',
  },
  {
    up: migration_20260610_095221.up,
    down: migration_20260610_095221.down,
    name: '20260610_095221',
  },
  {
    up: migration_20260611_072906.up,
    down: migration_20260611_072906.down,
    name: '20260611_072906',
  },
  {
    up: migration_20260611_080305.up,
    down: migration_20260611_080305.down,
    name: '20260611_080305',
  },
  {
    up: migration_20260613_075900.up,
    down: migration_20260613_075900.down,
    name: '20260613_075900',
  },
  {
    up: migration_20260613_080624.up,
    down: migration_20260613_080624.down,
    name: '20260613_080624',
  },
  {
    up: migration_20260707_082001.up,
    down: migration_20260707_082001.down,
    name: '20260707_082001',
  },
  {
    up: migration_20260707_083415.up,
    down: migration_20260707_083415.down,
    name: '20260707_083415',
  },
  {
    up: migration_20260707_084829.up,
    down: migration_20260707_084829.down,
    name: '20260707_084829',
  },
  {
    up: migration_20260709_115103.up,
    down: migration_20260709_115103.down,
    name: '20260709_115103',
  },
  {
    up: migration_20260712_045305.up,
    down: migration_20260712_045305.down,
    name: '20260712_045305',
  },
  {
    up: migration_20260720_042803.up,
    down: migration_20260720_042803.down,
    name: '20260720_042803',
  },
  {
    up: migration_20260722_200033.up,
    down: migration_20260722_200033.down,
    name: '20260722_200033',
  },
  {
    up: migration_20261013_203150.up,
    down: migration_20261013_203150.down,
    name: '20261013_203150',
  },
  {
    up: migration_20261018_112819.up,
    down: migration_20261018_112819.down,
    name: '20261018_112819',
  },
  {
    up: migration_20261019_104558.up,
    down: migration_20261019_104558.down,
    name: '20261019_104558',
  },
  {
    up: migration_20261019_110702.up,
    down: migration_20261019_110702.down,
    name: '20261019_110702',
  },
  {
    up: migration_20261020_202647.up,
    down: migration_20261020_202647.down,
    name: '20261020_202647',
  },
  {
    up: migration_20261021_071810.up,
    down: migration_20261021_071810.down,
    name: '20261021_071810',
  },
  {
    up: migration_20261022_090000.up,
    down: migration_20261022_090000.down,
    name: '20261022_090000',
  },
  {
    up: migration_20261022_100101.up,
    down: migration_20261022_100101.down,
    name: '20261022_100101',
  },
  {
    up: migration_20261022_232300.up,
    down: migration_20261022_232300.down,
    name: '20261022_232300',
  },
  {
    up: migration_20261023_082446_contact_messages.up,
    down: migration_20261023_082446_contact_messages.down,
    name: '20261023_082446_contact_messages',
  },
  {
    up: migration_20261025_022904.up,
    down: migration_20261025_022904.down,
    name: '20261025_022904',
  },
  {
    up: migration_20261025_182000_atelier_operations.up,
    down: migration_20261025_182000_atelier_operations.down,
    name: '20261025_182000_atelier_operations',
  },
  {
    up: migration_20261025_190000_atelier_compatibility_pricing.up,
    down: migration_20261025_190000_atelier_compatibility_pricing.down,
    name: '20261025_190000_atelier_compatibility_pricing',
  },
  {
    up: migration_20261025_191056.up,
    down: migration_20261025_191056.down,
    name: '20261025_191056',
  },
  {
    up: migration_20261026_080713.up,
    down: migration_20261026_080713.down,
    name: '20261026_080713',
  },
  {
    up: migration_20261026_090305.up,
    down: migration_20261026_090305.down,
    name: '20261026_090305',
  },
  {
    up: migration_20261026_095218.up,
    down: migration_20261026_095218.down,
    name: '20261026_095218',
  },
  {
    up: migration_20261026_163141_add_ship_specialisations.up,
    down: migration_20261026_163141_add_ship_specialisations.down,
    name: '20261026_163141_add_ship_specialisations',
  },
  {
    up: migration_20261028_182034.up,
    down: migration_20261028_182034.down,
    name: '20261028_182034',
  },
  {
    up: migration_20261029_000001_remove_ship_model_name_unique.up,
    down: migration_20261029_000001_remove_ship_model_name_unique.down,
    name: '20261029_000001_remove_ship_model_name_unique',
  },
  {
    up: migration_20261029_120000_group_shop_policy.up,
    down: migration_20261029_120000_group_shop_policy.down,
    name: '20261029_120000_group_shop_policy',
  },
  {
    up: migration_20261102_120000_add_special_skill_modifier.up,
    down: migration_20261102_120000_add_special_skill_modifier.down,
    name: '20261102_120000_add_special_skill_modifier',
  },
  {
    up: migration_20261102_140000_atelier_custom_sale_model_names.up,
    down: migration_20261102_140000_atelier_custom_sale_model_names.down,
    name: '20261102_140000_atelier_custom_sale_model_names',
  },
  {
    up: migration_20261102_150000_character_notes.up,
    down: migration_20261102_150000_character_notes.down,
    name: '20261102_150000_character_notes',
  },
  {
    up: migration_20261103_100000_shop_policy_presets.up,
    down: migration_20261103_100000_shop_policy_presets.down,
    name: '20261103_100000_shop_policy_presets',
  },
  {
    up: migration_20261107_120000_character_type.up,
    down: migration_20261107_120000_character_type.down,
    name: '20261107_120000_character_type',
  },
  {
    up: migration_20261116_120000_grenadier.up,
    down: migration_20261116_120000_grenadier.down,
    name: '20261116_120000_grenadier',
  },
  {
    up: migration_20261117_180000_atelier_dice_keep_add.up,
    down: migration_20261117_180000_atelier_dice_keep_add.down,
    name: '20261117_180000_atelier_dice_keep_add',
  },
  {
    up: migration_20261209_094505_enemy_generator.up,
    down: migration_20261209_094505_enemy_generator.down,
    name: '20261209_094505_enemy_generator',
  },
  {
    up: migration_20261209_113800_enemy_profile_shield_from_armor.up,
    down: migration_20261209_113800_enemy_profile_shield_from_armor.down,
    name: '20261209_113800_enemy_profile_shield_from_armor',
  },
  {
    up: migration_20261214_130748_enemy_weapon_filter_local_ammo.up,
    down: migration_20261214_130748_enemy_weapon_filter_local_ammo.down,
    name: '20261214_130748_enemy_weapon_filter_local_ammo'
  },
  {
    up: migration_20261223_025700_rules_devlogs.up,
    down: migration_20261223_025700_rules_devlogs.down,
    name: '20261223_025700_rules_devlogs'
  },
];
