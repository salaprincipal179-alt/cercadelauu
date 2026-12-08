import React from 'react';
import { Heart, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { ImageWithFallback } from '../../components/ui/ImageWithFallback';
import { formatCurrency } from '../../utils/formatters';
import { dataService } from '../../services/dataService';

export const FavoritesPage: React.FC = () => {
  const { snapshot, currentUser, refresh, notify } = useApp();
  if (!snapshot || !currentUser) return null;

  const favIds = new Set(
    snapshot.favorites.filter((f) => f.student_id === currentUser.id).map((f) => f.residence_id)
  );
  const favResidences = snapshot.residences.filter((r) => favIds.has(r.id));

  const removeFav = async (resId: string) => {
    await dataService.toggleFavorite(currentUser.id, resId);
    await refresh();
    notify('Residencia removida de favoritos.', 'info');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#123C68]">Residencias Favoritas</h1>
        <p className="text-xs text-slate-500">Guarda y compara las opciones que más te interesen</p>
      </div>

      {favResidences.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Heart className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-2 text-base font-bold text-[#123C68]">No tienes residencias guardadas</p>
          <Link to="/buscar" className="mt-3 inline-block rounded-xl bg-[#2875B9] px-4 py-2 text-xs font-bold text-white">
            Explorar residencias
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {favResidences.map((res) => (
            <div key={res.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
              <div className="relative h-44">
                <Link to={`/residencias/${res.id}`}>
                  <ImageWithFallback src={res.photos[0]} alt={res.name} className="h-full w-full object-cover" />
                </Link>
                <button
                  type="button"
                  onClick={() => removeFav(res.id)}
                  className="absolute right-3 top-3 rounded-full bg-red-500 p-2 text-white shadow"
                >
                  <Heart className="h-4 w-4 fill-current" />
                </button>
              </div>
              <div className="p-4">
                <Link to={`/residencias/${res.id}`} className="text-base font-bold text-[#123C68] hover:text-[#2875B9]">
                  {res.name}
                </Link>
                <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-[#2875B9]" /> {res.address}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-sm font-extrabold text-[#2875B9]">
                    Desde {formatCurrency(res.base_price, snapshot.app_settings)}
                  </span>
                  <Link to={`/residencias/${res.id}`} className="text-xs font-bold text-[#123C68] hover:underline">
                    Ver detalle →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
