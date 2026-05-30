
import React, { useState, useEffect, useMemo } from 'react';
import { fetchCreditors, addCreditor } from '../services/api';
import { Creditor } from '../types';
import { Search, Plus, BookUser, Loader2, X } from 'lucide-react';

const CreditorAddressBookPage: React.FC = () => {
    const [creditors, setCreditors] = useState<Creditor[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newCreditor, setNewCreditor] = useState<Omit<Creditor, 'id'>>({
        name: '',
        postalCode: '',
        address: '',
        phone: '',
        fax: '',
    });
    const [isAdding, setIsAdding] = useState(false);

    useEffect(() => {
        loadCreditors();
    }, []);

    const loadCreditors = async () => {
        setLoading(true);
        try {
            const data = await fetchCreditors();
            setCreditors(data);
        } catch (error) {
            console.error("Failed to load creditors", error);
        } finally {
            setLoading(false);
        }
    };

    const filteredCreditors = useMemo(() => {
        return creditors.filter(c =>
            c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            c.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
            c.phone.includes(searchTerm)
        );
    }, [creditors, searchTerm]);

    const handleOpenModal = () => {
        setNewCreditor({ name: '', postalCode: '', address: '', phone: '', fax: '' });
        setIsModalOpen(true);
    };

    const handleCloseModal = () => setIsModalOpen(false);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setNewCreditor(prev => ({ ...prev, [name]: value }));
    };

    const handleAddSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newCreditor.name) {
            alert('채권자명은 필수입니다.');
            return;
        }
        setIsAdding(true);
        try {
            const added = await addCreditor(newCreditor);
            setCreditors(prev => [added, ...prev]);
            handleCloseModal();
        } catch (error) {
            console.error("Failed to add creditor", error);
            alert('채권자 추가에 실패했습니다.');
        } finally {
            setIsAdding(false);
        }
    };

    return (
        <div className="max-w-7xl mx-auto space-y-8 pb-20">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                    <BookUser className="text-blue-500" size={32} />
                    채권자 주소록
                </h1>
                {/* FIX: Add onClick handler to open the add creditor modal */}
                <button onClick={handleOpenModal} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold">
                    <Plus size={18} /> 신규 채권자 추가
                </button>
            </div>

            <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
                    <input
                        type="text"
                        placeholder="채권자명, 주소, 연락처로 검색..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-12 pr-4 py-3 text-white placeholder-slate-600 focus:ring-2 focus:ring-blue-500"
                    />
                </div>
            </div>

            <div className="bg-slate-900 rounded-xl border border-slate-800 shadow-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-950 text-slate-400">
                            <tr>
                                <th className="px-6 py-4 font-bold">채권자명</th>
                                <th className="px-6 py-4 font-bold">주소</th>
                                <th className="px-6 py-4 font-bold">연락처</th>
                                <th className="px-6 py-4 font-bold">팩스</th>
                                <th className="px-6 py-4 font-bold text-right">관리</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                            {loading ? (
                                <tr>
                                    <td colSpan={5} className="text-center py-16 text-slate-500">
                                        <Loader2 className="animate-spin mx-auto" />
                                    </td>
                                </tr>
                            ) : filteredCreditors.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="text-center py-16 text-slate-500">
                                        결과가 없습니다.
                                    </td>
                                </tr>
                            ) : (
                                filteredCreditors.map(creditor => (
                                    <tr key={creditor.id} className="hover:bg-slate-800/50">
                                        <td className="px-6 py-4 font-medium text-white">{creditor.name}</td>
                                        <td className="px-6 py-4 text-slate-300">{creditor.address} ({creditor.postalCode})</td>
                                        <td className="px-6 py-4 text-slate-300">{creditor.phone}</td>
                                        <td className="px-6 py-4 text-slate-300">{creditor.fax}</td>
                                        <td className="px-6 py-4 text-right">
                                            <button className="text-blue-400 hover:underline text-xs">수정</button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                 <div className="p-4 bg-slate-950 border-t border-slate-800 text-xs text-slate-500">
                    총 {filteredCreditors.length}개의 채권자 정보가 조회되었습니다.
                </div>
            </div>
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="bg-slate-900 w-full max-w-lg rounded-2xl shadow-2xl border border-slate-700">
                        <div className="p-5 border-b border-slate-800 flex justify-between items-center">
                            <h3 className="font-bold text-white text-lg">신규 채권자 추가</h3>
                            <button onClick={handleCloseModal} className="p-1 rounded-full text-slate-400 hover:bg-slate-700">
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleAddSubmit}>
                            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-slate-400 mb-2">채권자명</label>
                                    <input name="name" value={newCreditor.name} onChange={handleInputChange} className="w-full p-2 bg-slate-950 border border-slate-700 rounded text-white" required />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-400 mb-2">우편번호</label>
                                    <input name="postalCode" value={newCreditor.postalCode} onChange={handleInputChange} className="w-full p-2 bg-slate-950 border border-slate-700 rounded text-white" />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-slate-400 mb-2">주소</label>
                                    <input name="address" value={newCreditor.address} onChange={handleInputChange} className="w-full p-2 bg-slate-950 border border-slate-700 rounded text-white" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-400 mb-2">연락처</label>
                                    <input name="phone" value={newCreditor.phone} onChange={handleInputChange} className="w-full p-2 bg-slate-950 border border-slate-700 rounded text-white" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-400 mb-2">팩스</label>
                                    <input name="fax" value={newCreditor.fax} onChange={handleInputChange} className="w-full p-2 bg-slate-950 border border-slate-700 rounded text-white" />
                                </div>
                            </div>
                            <div className="p-4 bg-slate-800/50 rounded-b-2xl flex justify-end gap-3">
                                <button type="button" onClick={handleCloseModal} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-lg">취소</button>
                                <button type="submit" disabled={isAdding} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg flex items-center gap-2">
                                    {isAdding ? <Loader2 className="animate-spin" /> : <Plus />} 추가하기
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CreditorAddressBookPage;
