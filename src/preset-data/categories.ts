/**
 * Preset category seed data.
 * Embedded directly (not read from file) so it works in production builds.
 */

export interface PresetCategory {
  id: string
  name: string
  parent_id: string | null
  icon: string
  sort_order: number
}

export const presetCategories: PresetCategory[] = [
  // ===== 餐饮饮食 =====
  { id: 'cat_food', name: '餐饮饮食', parent_id: null, icon: '🍽️', sort_order: 1 },
  { id: 'cat_food_meal', name: '三餐正餐', parent_id: 'cat_food', icon: '🍚', sort_order: 1 },
  { id: 'cat_food_snack', name: '零食小吃', parent_id: 'cat_food', icon: '🍿', sort_order: 2 },
  { id: 'cat_food_drink', name: '水果饮料', parent_id: 'cat_food', icon: '🧋', sort_order: 3 },
  { id: 'cat_food_delivery', name: '外卖外送', parent_id: 'cat_food', icon: '🛵', sort_order: 4 },
  { id: 'cat_food_party', name: '聚餐请客', parent_id: 'cat_food', icon: '🥂', sort_order: 5 },
  { id: 'cat_food_grocery', name: '食材调料', parent_id: 'cat_food', icon: '🧅', sort_order: 6 },

  // ===== 交通出行 =====
  { id: 'cat_transport', name: '交通出行', parent_id: null, icon: '🚗', sort_order: 2 },
  { id: 'cat_transport_metro', name: '公交地铁', parent_id: 'cat_transport', icon: '🚇', sort_order: 1 },
  { id: 'cat_transport_taxi', name: '打车网约', parent_id: 'cat_transport', icon: '🚕', sort_order: 2 },
  { id: 'cat_transport_fuel', name: '加油充电', parent_id: 'cat_transport', icon: '⛽', sort_order: 3 },
  { id: 'cat_transport_parking', name: '停车过路', parent_id: 'cat_transport', icon: '🅿️', sort_order: 4 },
  { id: 'cat_transport_maintain', name: '维修保养', parent_id: 'cat_transport', icon: '🔧', sort_order: 5 },
  { id: 'cat_transport_bike', name: '共享单车', parent_id: 'cat_transport', icon: '🚲', sort_order: 6 },

  // ===== 购物消费 =====
  { id: 'cat_shopping', name: '购物消费', parent_id: null, icon: '🛒', sort_order: 3 },
  { id: 'cat_shopping_daily', name: '日用百货', parent_id: 'cat_shopping', icon: '🧴', sort_order: 1 },
  { id: 'cat_shopping_electronics', name: '数码电器', parent_id: 'cat_shopping', icon: '📱', sort_order: 2 },
  { id: 'cat_shopping_furniture', name: '家居装饰', parent_id: 'cat_shopping', icon: '🛋️', sort_order: 3 },
  { id: 'cat_shopping_books', name: '图书文具', parent_id: 'cat_shopping', icon: '📚', sort_order: 4 },
  { id: 'cat_shopping_pets', name: '宠物用品', parent_id: 'cat_shopping', icon: '🐱', sort_order: 5 },
  { id: 'cat_shopping_smoke', name: '烟酒茶叶', parent_id: 'cat_shopping', icon: '🍷', sort_order: 6 },

  // ===== 住房物业 =====
  { id: 'cat_housing', name: '住房物业', parent_id: null, icon: '🏠', sort_order: 4 },
  { id: 'cat_housing_rent', name: '房租房贷', parent_id: 'cat_housing', icon: '🏡', sort_order: 1 },
  { id: 'cat_housing_utilities', name: '水电燃气', parent_id: 'cat_housing', icon: '💡', sort_order: 2 },
  { id: 'cat_housing_property', name: '物业取暖', parent_id: 'cat_housing', icon: '🏢', sort_order: 3 },
  { id: 'cat_housing_repair', name: '维修装修', parent_id: 'cat_housing', icon: '🔨', sort_order: 4 },
  { id: 'cat_housing_cleaning', name: '家居家清', parent_id: 'cat_housing', icon: '🧹', sort_order: 5 },

  // ===== 医疗健康 =====
  { id: 'cat_health', name: '医疗健康', parent_id: null, icon: '🏥', sort_order: 5 },
  { id: 'cat_health_doctor', name: '门诊住院', parent_id: 'cat_health', icon: '👨‍⚕️', sort_order: 1 },
  { id: 'cat_health_medicine', name: '药品器械', parent_id: 'cat_health', icon: '💊', sort_order: 2 },
  { id: 'cat_health_checkup', name: '体检检查', parent_id: 'cat_health', icon: '🩺', sort_order: 3 },
  { id: 'cat_health_fitness', name: '健身运动', parent_id: 'cat_health', icon: '🏃', sort_order: 4 },
  { id: 'cat_health_supplement', name: '营养保健', parent_id: 'cat_health', icon: '💪', sort_order: 5 },

  // ===== 教育学习 =====
  { id: 'cat_education', name: '教育学习', parent_id: null, icon: '📖', sort_order: 6 },
  { id: 'cat_education_course', name: '培训课程', parent_id: 'cat_education', icon: '🎓', sort_order: 1 },
  { id: 'cat_education_books', name: '书籍资料', parent_id: 'cat_education', icon: '📕', sort_order: 2 },
  { id: 'cat_education_exam', name: '考试报名', parent_id: 'cat_education', icon: '📝', sort_order: 3 },
  { id: 'cat_education_stationery', name: '文具耗材', parent_id: 'cat_education', icon: '✏️', sort_order: 4 },
  { id: 'cat_education_subscription', name: '会员订阅', parent_id: 'cat_education', icon: '📱', sort_order: 5 },

  // ===== 休闲娱乐 =====
  { id: 'cat_entertainment', name: '休闲娱乐', parent_id: null, icon: '🎮', sort_order: 7 },
  { id: 'cat_entertainment_movie', name: '影视音乐', parent_id: 'cat_entertainment', icon: '🎬', sort_order: 1 },
  { id: 'cat_entertainment_game', name: '游戏竞技', parent_id: 'cat_entertainment', icon: '🎮', sort_order: 2 },
  { id: 'cat_entertainment_travel', name: '旅游度假', parent_id: 'cat_entertainment', icon: '✈️', sort_order: 3 },
  { id: 'cat_entertainment_sport', name: '运动健身', parent_id: 'cat_entertainment', icon: '⚽', sort_order: 4 },
  { id: 'cat_entertainment_hobby', name: '兴趣爱好', parent_id: 'cat_entertainment', icon: '🎨', sort_order: 5 },

  // ===== 通讯网络 =====
  { id: 'cat_communication', name: '通讯网络', parent_id: null, icon: '📞', sort_order: 8 },
  { id: 'cat_communication_phone', name: '手机话费', parent_id: 'cat_communication', icon: '📱', sort_order: 1 },
  { id: 'cat_communication_broadband', name: '宽带网费', parent_id: 'cat_communication', icon: '🌐', sort_order: 2 },
  { id: 'cat_communication_software', name: '软件订阅', parent_id: 'cat_communication', icon: '💻', sort_order: 3 },
  { id: 'cat_communication_accessory', name: '设备耗材', parent_id: 'cat_communication', icon: '🎧', sort_order: 4 },

  // ===== 服饰美容 =====
  { id: 'cat_clothing', name: '服饰美容', parent_id: null, icon: '👗', sort_order: 9 },
  { id: 'cat_clothing_clothes', name: '服装鞋帽', parent_id: 'cat_clothing', icon: '👕', sort_order: 1 },
  { id: 'cat_clothing_skincare', name: '护肤彩妆', parent_id: 'cat_clothing', icon: '💄', sort_order: 2 },
  { id: 'cat_clothing_hair', name: '美发造型', parent_id: 'cat_clothing', icon: '💇', sort_order: 3 },
  { id: 'cat_clothing_accessory', name: '首饰配饰', parent_id: 'cat_clothing', icon: '💍', sort_order: 4 },
  { id: 'cat_clothing_care', name: '个护清洁', parent_id: 'cat_clothing', icon: '🧼', sort_order: 5 },

  // ===== 人情社交 =====
  { id: 'cat_social', name: '人情社交', parent_id: null, icon: '🎁', sort_order: 10 },
  { id: 'cat_social_redenvelope', name: '红包礼物', parent_id: 'cat_social', icon: '🧧', sort_order: 1 },
  { id: 'cat_social_parents', name: '孝敬长辈', parent_id: 'cat_social', icon: '👴', sort_order: 2 },
  { id: 'cat_social_charity', name: '慈善捐款', parent_id: 'cat_social', icon: '🤝', sort_order: 3 },
  { id: 'cat_social_party', name: '聚会社交', parent_id: 'cat_social', icon: '🎉', sort_order: 4 },
  { id: 'cat_social_wedding', name: '婚丧嫁娶', parent_id: 'cat_social', icon: '💒', sort_order: 5 },

  // ===== 金融保险 =====
  { id: 'cat_finance', name: '金融保险', parent_id: null, icon: '💰', sort_order: 11 },
  { id: 'cat_finance_insurance', name: '保险保费', parent_id: 'cat_finance', icon: '🛡️', sort_order: 1 },
  { id: 'cat_finance_interest', name: '贷款利息', parent_id: 'cat_finance', icon: '📊', sort_order: 2 },
  { id: 'cat_finance_loss', name: '投资亏损', parent_id: 'cat_finance', icon: '📉', sort_order: 3 },
  { id: 'cat_finance_fee', name: '手续费', parent_id: 'cat_finance', icon: '🧾', sort_order: 4 },

  // ===== 其他支出 =====
  { id: 'cat_other', name: '其他支出', parent_id: null, icon: '📦', sort_order: 12 },
  { id: 'cat_other_delivery', name: '快递物流', parent_id: 'cat_other', icon: '📮', sort_order: 1 },
  { id: 'cat_other_documents', name: '证件办理', parent_id: 'cat_other', icon: '📋', sort_order: 2 },
  { id: 'cat_other_fine', name: '罚款缴费', parent_id: 'cat_other', icon: '⚠️', sort_order: 3 },
  { id: 'cat_other_loss', name: '意外损失', parent_id: 'cat_other', icon: '💸', sort_order: 4 },
  { id: 'cat_other_misc', name: '其他杂项', parent_id: 'cat_other', icon: '❓', sort_order: 5 }
]
