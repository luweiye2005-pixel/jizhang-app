import { useState, useCallback, useMemo, useEffect } from 'react'
import { useApp } from '../../store/AppContext'
import { expenseService } from '../../services/expenseService'
import { getToday } from '../../utils/format'
import Toast from '../../components/Toast'

// ===== Constants =====
const NUMBER_KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['.', '0', '⌫']
]

export default function AddExpensePage(): React.ReactElement {
  const { categories, refreshCategories, currentAccount } = useApp()

  // Form state
  const [amountStr, setAmountStr] = useState('')
  const [selectedPrimaryId, setSelectedPrimaryId] = useState<string | null>(null)
  const [selectedSecondaryId, setSelectedSecondaryId] = useState<string | null>(null)
  const [date, setDate] = useState(getToday())
  const [note, setNote] = useState('')
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  // Reset category selection when switching accounts
  useEffect(() => {
    setSelectedPrimaryId(null)
    setSelectedSecondaryId(null)
  }, [currentAccount?.id])

  // Derived state
  const primaryCategories = useMemo(() => categories.filter(c => !c.isHidden), [categories])
  const selectedPrimary = useMemo(
    () => primaryCategories.find(c => c.id === selectedPrimaryId),
    [primaryCategories, selectedPrimaryId]
  )
  const secondaryCategories = useMemo(
    () => selectedPrimary?.children.filter(c => !c.isHidden) ?? [],
    [selectedPrimary]
  )

  // Amount helpers
  const amount = parseFloat(amountStr) || 0
  const isValidAmount = amount > 0 && amount <= 99999999.99
  const displayAmount = amountStr || '0'

  // ===== Number pad handler =====
  const handleKeyPress = useCallback((key: string) => {
    if (key === '⌫') {
      setAmountStr(prev => prev.slice(0, -1))
      return
    }
    if (key === '.') {
      if (amountStr.includes('.')) return
      if (amountStr === '') {
        setAmountStr('0.')
        return
      }
      setAmountStr(prev => prev + '.')
      return
    }
    // Prevent more than 2 decimal places
    const dotIndex = amountStr.indexOf('.')
    if (dotIndex !== -1 && amountStr.length - dotIndex > 2) return
    // Prevent leading zeros (except "0.")
    if (amountStr === '0' && key !== '.') {
      setAmountStr(key)
      return
    }
    // Max 10 digits total
    if (amountStr.replace('.', '').length >= 10) return

    setAmountStr(prev => prev + key)
  }, [amountStr])

  // ===== Category selection =====
  const handlePrimarySelect = useCallback((id: string) => {
    if (id === selectedPrimaryId) {
      setSelectedPrimaryId(null)
      setSelectedSecondaryId(null)
    } else {
      setSelectedPrimaryId(id)
      setSelectedSecondaryId(null)
    }
  }, [selectedPrimaryId])

  const handleSecondarySelect = useCallback((id: string) => {
    setSelectedSecondaryId(id === selectedSecondaryId ? null : id)
  }, [selectedSecondaryId])

  // ===== Save =====
  const handleSave = useCallback(async () => {
    if (!isValidAmount) {
      setToast({ message: '请输入有效的金额', type: 'error' })
      return
    }
    if (!selectedPrimaryId || !selectedSecondaryId) {
      setToast({ message: '请选择支出分类', type: 'error' })
      return
    }

    try {
      await expenseService.add({
        amount,
        categoryId: selectedSecondaryId,
        date,
        note: note.trim()
      })

      // Reset form
      setAmountStr('')
      setSelectedPrimaryId(null)
      setSelectedSecondaryId(null)
      setDate(getToday())
      setNote('')
      setToast({ message: '记账成功！', type: 'success' })
    } catch (err) {
      setToast({ message: '保存失败，请重试', type: 'error' })
      console.error(err)
    }
  }, [amount, isValidAmount, selectedPrimaryId, selectedSecondaryId, date, note])

  // ===== Render =====
  return (
    <div className="max-w-4xl mx-auto">
      <Toast
        message={toast?.message ?? ''}
        type={toast?.type ?? 'success'}
        visible={toast !== null}
        onClose={() => setToast(null)}
      />

      <div className="flex gap-6">
        {/* Left side: Amount pad */}
        <div className="flex-1 bg-white rounded-xl shadow-sm p-6">
          {/* Amount display */}
          <div className="mb-6 text-center">
            <div className="text-5xl font-bold text-gray-900 font-mono tracking-tight truncate">
              ¥{displayAmount}
            </div>
            {amount > 0 && (
              <div className="text-sm text-gray-400 mt-1">
                {amount >= 10000
                  ? `${(amount / 10000).toFixed(2)}万元`
                  : `${amount.toFixed(2)}元`}
              </div>
            )}
          </div>

          {/* Number pad */}
          <div className="grid grid-cols-3 gap-2">
            {NUMBER_KEYS.flat().map(key => (
              <button
                key={key}
                onClick={() => handleKeyPress(key)}
                className={`h-14 text-xl font-medium rounded-lg transition-colors select-none
                  ${key === '⌫'
                    ? 'bg-gray-100 hover:bg-gray-200 text-gray-600 active:bg-gray-300'
                    : 'bg-gray-50 hover:bg-gray-100 text-gray-800 active:bg-gray-200'
                  }`}
              >
                {key === '⌫' ? (
                  <svg className="w-6 h-6 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M12 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M3 12l6.414-6.414A2 2 0 0110.828 5H19a2 2 0 012 2v10a2 2 0 01-2 2h-8.172a2 2 0 01-1.414-.586L3 12z" />
                  </svg>
                ) : (
                  key
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Right side: Category, Date, Note */}
        <div className="w-80 flex flex-col gap-4">
          {/* Category picker */}
          <div className="bg-white rounded-xl shadow-sm p-4">
            <h3 className="text-sm font-medium text-gray-500 mb-3">选择分类</h3>

            {/* Primary categories */}
            <div className="flex flex-wrap gap-1.5 mb-3">
              {primaryCategories.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => handlePrimarySelect(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                    selectedPrimaryId === cat.id
                      ? 'bg-blue-500 text-white shadow-sm'
                      : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {cat.icon} {cat.name}
                </button>
              ))}
            </div>

            {/* Secondary categories */}
            {selectedPrimary && (
              <div className="border-t border-gray-100 pt-3">
                <div className="flex flex-wrap gap-1.5">
                  {secondaryCategories.map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => handleSecondarySelect(cat.id)}
                      className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                        selectedSecondaryId === cat.id
                          ? 'bg-green-500 text-white shadow-sm'
                          : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      {cat.icon} {cat.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Date picker */}
          <div className="bg-white rounded-xl shadow-sm p-4">
            <h3 className="text-sm font-medium text-gray-500 mb-2">日期</h3>
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 text-gray-700
                         focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Note input */}
          <div className="bg-white rounded-xl shadow-sm p-4">
            <h3 className="text-sm font-medium text-gray-500 mb-2">备注（可选）</h3>
            <input
              type="text"
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="例如：食堂午饭"
              maxLength={200}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 text-gray-700
                         placeholder-gray-300 focus:outline-none focus:ring-2
                         focus:ring-blue-500 focus:border-transparent"
            />
            {note.length > 0 && (
              <div className="text-right text-xs text-gray-400 mt-1">{note.length}/200</div>
            )}
          </div>

          {/* Save button */}
          <button
            onClick={handleSave}
            disabled={!isValidAmount || !selectedSecondaryId}
            className={`w-full py-3 rounded-xl text-white font-medium text-lg transition-all
              ${isValidAmount && selectedSecondaryId
                ? 'bg-blue-500 hover:bg-blue-600 active:bg-blue-700 shadow-sm hover:shadow-md'
                : 'bg-gray-300 cursor-not-allowed'
              }`}
          >
            💾 保存
          </button>
        </div>
      </div>
    </div>
  )
}
